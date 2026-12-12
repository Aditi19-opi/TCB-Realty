/**
 * TCB Realty — Property Catalog, API-Backed Search/Filter/Pagination Engine,
 * Quick-View Detail & Mortgage Modal, Saved Shortlist Drawer & Dashboard Hydration.
 */
(function () {
  const api = window.TCBApi;
  const CATALOG = (api && api.FALLBACK_CATALOG) || [];

  function formatAUD(n) {
    return "$" + Number(n).toLocaleString("en-US");
  }

  function assetUrl(relPath) {
    return api ? api.resolveAsset(relPath) : relPath;
  }

  function pageUrl(name) {
    return api ? api.resolvePage(name) : name;
  }

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  /* ------------------------------------------------------------------------
     1. Floating Saved Shortlist FAB & Slide-Over Drawer
     ------------------------------------------------------------------------ */
  let shortlistDrawer = null;
  let savedBadge = null;
  let savedIdsCache = readStorage("tcb_saved_listings", []);

  function ensureShortlistUI() {
    if (document.getElementById("savedFab")) return;

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "savedFab";
    fab.className = "saved-fab";
    fab.setAttribute("aria-label", "Open saved properties shortlist");
    fab.innerHTML =
      '<i class="fa-solid fa-heart"></i><span>Shortlist</span><span class="saved-count-badge" id="savedBadgeCount">0</span>';
    document.body.appendChild(fab);
    savedBadge = fab.querySelector("#savedBadgeCount");

    const drawer = document.createElement("aside");
    drawer.className = "shortlist-drawer";
    drawer.id = "shortlistDrawer";
    drawer.setAttribute("aria-label", "Saved properties shortlist");
    drawer.innerHTML =
      '<div class="shortlist-header">' +
      '  <div><span class="eyebrow" style="margin-bottom:4px;">Your Portfolio</span><h3>Saved Shortlist</h3></div>' +
      '  <button type="button" class="tcb-modal-close" style="position:static;" aria-label="Close shortlist"><i class="fa-solid fa-xmark"></i></button>' +
      "</div>" +
      '<div class="shortlist-body" id="shortlistBody"></div>' +
      '<div class="shortlist-footer">' +
      `  <a href="${pageUrl("dashboard.html")}" class="learn" style="width:100%;">Open Bidding Dashboard</a>` +
      "</div>";
    document.body.appendChild(drawer);
    shortlistDrawer = drawer;

    fab.addEventListener("click", function () {
      drawer.classList.add("is-open");
      renderShortlistBody();
    });

    drawer.querySelector(".tcb-modal-close").addEventListener("click", function () {
      drawer.classList.remove("is-open");
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        drawer.classList.remove("is-open");
        closePropertyModal();
      }
    });
  }

  function renderShortlistBody() {
    const body = document.getElementById("shortlistBody");
    if (!body) return;
    const items = savedIdsCache
      .map((id) => CATALOG.find((c) => c.id === id))
      .filter(Boolean);

    if (items.length === 0) {
      body.innerHTML =
        '<div style="text-align:center;padding:42px 16px;color:var(--ink-secondary);">' +
        '<i class="fa-regular fa-heart" style="font-size:2rem;color:var(--accent-gold);margin-bottom:12px;"></i>' +
        '<p style="font-size:0.92rem;">No saved residences yet. Tap the heart icon on any property card to curate your shortlist.</p>' +
        "</div>";
      return;
    }

    body.innerHTML = "";
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "shortlist-item";
      row.innerHTML =
        `<img src="${assetUrl(item.image)}" alt="${item.title}" />` +
        `<div class="shortlist-item-info">` +
        `  <h5>${formatAUD(item.price)}</h5>` +
        `  <p>${item.title} • ${item.location}</p>` +
        `</div>` +
        `<button type="button" class="shortlist-remove" aria-label="Remove ${item.title}"><i class="fa-solid fa-xmark"></i></button>`;

      row.querySelector("img").addEventListener("click", () => {
        shortlistDrawer.classList.remove("is-open");
        openPropertyModal(item);
      });
      row.querySelector(".shortlist-item-info").addEventListener("click", () => {
        shortlistDrawer.classList.remove("is-open");
        openPropertyModal(item);
      });
      row.querySelector(".shortlist-remove").addEventListener("click", () => {
        handleToggleSaved(item.id);
      });
      body.appendChild(row);
    });
  }

  function syncSavedUI() {
    if (savedBadge) {
      savedBadge.textContent = String(savedIdsCache.length);
    }
    document.querySelectorAll("[data-property-id]").forEach((card) => {
      const id = card.getAttribute("data-property-id");
      const heart = card.querySelector(".fa-heart");
      if (!heart) return;
      const liked = savedIdsCache.includes(id);
      heart.classList.toggle("is-liked", liked);
      heart.classList.toggle("fa-solid", liked);
      heart.classList.toggle("fa-regular", !liked);
    });
    if (shortlistDrawer && shortlistDrawer.classList.contains("is-open")) {
      renderShortlistBody();
    }
  }

  async function handleToggleSaved(id) {
    if (api) {
      const res = await api.toggleShortlist(id);
      savedIdsCache = res.ids || [];
      if (window.TCBToast) {
        window.TCBToast.show(
          res.saved ? "Residence saved to shortlist." : "Removed from shortlist.",
          res.saved ? "fa-heart" : "fa-heart-crack"
        );
      }
    }
    syncSavedUI();
  }

  /* ------------------------------------------------------------------------
     2. Property Detail & Mortgage Calculator Modal
     ------------------------------------------------------------------------ */
  let modalBackdrop = null;
  let currentModalItem = null;

  function ensureModal() {
    if (modalBackdrop) return;
    modalBackdrop = document.createElement("div");
    modalBackdrop.className = "tcb-modal-backdrop";
    modalBackdrop.id = "propertyModalBackdrop";
    modalBackdrop.innerHTML =
      '<div class="tcb-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
      '  <div class="tcb-modal-grid">' +
      '    <div class="tcb-modal-media"><img id="modalImg" src="" alt="" /></div>' +
      '    <div class="tcb-modal-content">' +
      '      <button type="button" class="tcb-modal-close" aria-label="Close modal"><i class="fa-solid fa-xmark"></i></button>' +
      '      <span class="eyebrow" id="modalBadge">Residence</span>' +
      '      <h3 id="modalTitle"></h3>' +
      '      <div class="tcb-modal-price" id="modalPrice"></div>' +
      '      <p style="font-size:0.86rem;color:var(--ink-secondary);margin-bottom:10px;" id="modalLocation"></p>' +
      '      <div class="tcb-modal-specs" id="modalSpecs"></div>' +
      '      <p style="font-size:0.9rem;color:var(--ink-secondary);line-height:1.65;" id="modalDesc"></p>' +
      '      <div class="mortgage-box">' +
      '        <h5>Estimated Monthly Repayment (30 Yr)</h5>' +
      '        <div class="mortgage-row">' +
      '          <div><label for="calcDeposit">Deposit (%)</label><input id="calcDeposit" type="number" min="5" max="80" value="20" /></div>' +
      '          <div><label for="calcRate">Interest Rate (% p.a.)</label><input id="calcRate" type="number" step="0.1" min="1" max="15" value="6.2" /></div>' +
      "        </div>" +
      '        <div class="mortgage-result"><span>Estimated Monthly:</span><strong id="calcMonthly">$0 / mo</strong></div>' +
      "      </div>" +
      '      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;">' +
      '        <button type="button" class="learn" id="modalBidBtn">Submit Indicative Offer</button>' +
      `        <a href="${pageUrl("contact.html")}" class="tcb">Book Private Inspection</a>` +
      "      </div>" +
      '      <div class="form-feedback" id="modalFeedback" aria-live="polite"></div>' +
      "    </div>" +
      "  </div>" +
      "</div>";
    document.body.appendChild(modalBackdrop);

    modalBackdrop
      .querySelector(".tcb-modal-close")
      .addEventListener("click", closePropertyModal);
    modalBackdrop.addEventListener("click", function (e) {
      if (e.target === modalBackdrop) closePropertyModal();
    });

    const recalc = () => {
      if (!currentModalItem) return;
      const depPct = Math.min(
        80,
        Math.max(5, Number(document.getElementById("calcDeposit").value || 20))
      );
      const rate = Math.max(
        0.5,
        Number(document.getElementById("calcRate").value || 6.2)
      );
      const principal = currentModalItem.price * (1 - depPct / 100);
      const monthlyRate = rate / 100 / 12;
      const n = 360;
      const payment =
        (principal * (monthlyRate * Math.pow(1 + monthlyRate, n))) /
        (Math.pow(1 + monthlyRate, n) - 1);
      document.getElementById("calcMonthly").textContent =
        formatAUD(Math.round(payment)) + " / mo";
    };

    document.getElementById("calcDeposit").addEventListener("input", recalc);
    document.getElementById("calcRate").addEventListener("input", recalc);

    document.getElementById("modalBidBtn").addEventListener("click", async function () {
      if (!currentModalItem || !api) return;
      await api.submitBid({
        propertyId: currentModalItem.id,
        title: currentModalItem.title,
        location: currentModalItem.location,
        amount: currentModalItem.price
      });
      document.getElementById("modalFeedback").textContent =
        "Indicative offer logged to your Bidding Dashboard.";
      if (window.TCBToast) {
        window.TCBToast.show("Indicative offer logged for " + currentModalItem.title + ".");
      }
    });
  }

  function openPropertyModal(item) {
    ensureModal();
    currentModalItem = item;
    document.getElementById("modalImg").src = assetUrl(item.image);
    document.getElementById("modalImg").alt = item.title;
    document.getElementById("modalBadge").textContent = item.badge || item.type;
    document.getElementById("modalTitle").textContent = item.title;
    document.getElementById("modalPrice").textContent = formatAUD(item.price);
    document.getElementById("modalLocation").innerHTML =
      `<i class="fa-solid fa-location-dot" style="color:var(--bg-oxblood);margin-right:6px;"></i>${item.location}`;
    document.getElementById("modalSpecs").innerHTML =
      `<span class="spec-chip"><i class="fa-solid fa-bed"></i> ${item.beds} Beds</span>` +
      `<span class="spec-chip"><i class="fa-solid fa-bath"></i> ${item.baths} Baths</span>` +
      `<span class="spec-chip"><i class="fa-solid fa-car"></i> ${item.cars} Cars</span>` +
      `<span class="spec-chip"><i class="fa-solid fa-ruler-combined"></i> ${item.area}</span>`;
    document.getElementById("modalDesc").textContent = item.description;
    document.getElementById("modalFeedback").textContent = "";
    document.getElementById("calcDeposit").dispatchEvent(new Event("input"));
    modalBackdrop.classList.add("is-open");
  }

  function closePropertyModal() {
    if (modalBackdrop) {
      modalBackdrop.classList.remove("is-open");
    }
  }

  window.TCBOpenPropertyById = function (id) {
    const found = CATALOG.find((c) => c.id === id);
    if (found) openPropertyModal(found);
  };

  function createPropertyCard(item, delay) {
    const card = document.createElement("div");
    card.className = "container-flex-1 is-revealed";
    card.setAttribute("data-property-id", item.id);
    if (delay) {
      card.style.animation = `heroRise 520ms var(--ease-out-expo) ${delay}ms both`;
    }
    const saved = savedIdsCache.includes(item.id);
    card.innerHTML =
      `<span class="property-badge">${item.badge}</span>` +
      `<img src="${assetUrl(item.image)}" alt="${item.title}" loading="lazy" />` +
      `<div class="img-text">` +
      `  <div class="img-text-flex">` +
      `    <h4>${formatAUD(item.price)}</h4>` +
      `    <i class="${saved ? "fa-solid is-liked" : "fa-regular"} fa-heart" role="button" tabindex="0" aria-label="Save ${item.title}"></i>` +
      `  </div>` +
      `  <p><i class="fa-solid fa-location-dot"></i>${item.title} • ${item.location}</p>` +
      `  <div class="card-specs-line">` +
      `    <span><i class="fa-solid fa-bed"></i> ${item.beds}</span>` +
      `    <span><i class="fa-solid fa-bath"></i> ${item.baths}</span>` +
      `    <span><i class="fa-solid fa-car"></i> ${item.cars}</span>` +
      `    <span>${item.area}</span>` +
      `  </div>` +
      `</div>`;

    const heart = card.querySelector(".fa-heart");
    heart.addEventListener("click", function (e) {
      e.stopPropagation();
      handleToggleSaved(item.id);
    });

    if (window.TCBCompare) {
      window.TCBCompare.attachToCard(card, item.id);
    }

    card.addEventListener("click", function () {
      openPropertyModal(item);
    });
    return card;
  }

  /* ------------------------------------------------------------------------
     3. Bind Static Cards Across Pages to Shortlist, Compare & Modal
     ------------------------------------------------------------------------ */
  ensureShortlistUI();

  if (api) {
    api.getShortlist().then((ids) => {
      savedIdsCache = ids;
      syncSavedUI();
    });
  }

  document.querySelectorAll(".container-flex-1").forEach((card, index) => {
    if (card.closest("#liveListingsGrid")) return;
    const imgEl = card.querySelector("img");
    const priceEl = card.querySelector("h4");
    const locEl = card.querySelector(".img-text p");
    const srcAttr = (imgEl && imgEl.getAttribute("src")) || "";
    const normalizedSrc = srcAttr.replace(/^\.\.\//, "");
    const matched =
      CATALOG.find((c) => normalizedSrc === c.image) ||
      CATALOG[index % CATALOG.length];

    const id = card.getAttribute("data-property-id") || matched.id;
    card.setAttribute("data-property-id", id);

    const heart = card.querySelector(".fa-heart");
    if (heart) {
      heart.addEventListener("click", function (e) {
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleToggleSaved(id);
      });
    }

    if (window.TCBCompare) {
      window.TCBCompare.attachToCard(card, id);
    }

    card.addEventListener("click", function () {
      const item = Object.assign({}, matched, {
        id,
        title: (locEl && locEl.textContent.trim()) || matched.title,
        price:
          Number(
            (priceEl && priceEl.textContent.replace(/[^0-9]/g, "")) ||
              matched.price
          ) || matched.price,
        image: normalizedSrc || matched.image
      });
      openPropertyModal(item);
    });
  });

  syncSavedUI();

  function renderPaginationBar(container, totalItems, perPage, currentPage, onChange) {
    if (!container) return;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    container.innerHTML = "";
    if (totalItems <= perPage) return;

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "page-btn";
    prevBtn.disabled = currentPage <= 1;
    prevBtn.innerHTML = '<i class="fa-solid fa-angle-left"></i> Prev';
    prevBtn.addEventListener("click", () => onChange(currentPage - 1));
    container.appendChild(prevBtn);

    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-btn" + (p === currentPage ? " is-active" : "");
      btn.textContent = String(p);
      btn.setAttribute("aria-label", "Page " + p);
      btn.addEventListener("click", () => onChange(p));
      container.appendChild(btn);
    }

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "page-btn";
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.innerHTML = 'Next <i class="fa-solid fa-angle-right"></i>';
    nextBtn.addEventListener("click", () => onChange(currentPage + 1));
    container.appendChild(nextBtn);

    const info = document.createElement("span");
    info.className = "page-info";
    info.textContent = `Page ${currentPage} of ${totalPages}`;
    container.appendChild(info);
  }

  /* ------------------------------------------------------------------------
     4. Live API-Backed Marketplace Filtering, Sorting & Pagination
     ------------------------------------------------------------------------ */
  const liveGrid = document.getElementById("liveListingsGrid");
  const searchForm = document.querySelector(".search-form");

  if (liveGrid && api) {
    const locationInput = searchForm
      ? searchForm.querySelector('input[type="text"]')
      : null;
    const priceInput = document.getElementById("price");
    const bedsInput = document.getElementById("beds");
    const typePills = document.querySelectorAll(".type-pill");
    const sortSelect = document.getElementById("sortListings");
    const resultsMeta = document.getElementById("resultsMeta");
    const resetBtn = document.getElementById("resetFilters");
    const paginationEl = document.getElementById("listingsPagination");

    const PAGE_SIZE = 6;
    let activeType = "All";
    let currentPage = 1;

    async function applyFilters(resetPage = true) {
      if (resetPage) currentPage = 1;
      const resp = await api.getListings({
        q: locationInput ? locationInput.value.trim() : "",
        price: priceInput ? priceInput.value : "",
        beds: bedsInput ? bedsInput.value : "",
        type: activeType,
        sort: sortSelect ? sortSelect.value : "featured",
        page: currentPage,
        limit: PAGE_SIZE
      });

      const { items, total, page } = resp;
      currentPage = page;
      liveGrid.innerHTML = "";

      const startIdx = (currentPage - 1) * PAGE_SIZE;
      if (resultsMeta) {
        resultsMeta.textContent =
          total === 0
            ? "0 residences matched"
            : `Showing ${startIdx + 1}–${startIdx + items.length} of ${total} residences`;
      }

      if (items.length === 0) {
        if (paginationEl) paginationEl.innerHTML = "";
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.innerHTML =
          "<h4>No matching residences found</h4>" +
          "<p>Try widening your price bracket, bedroom count, or location search.</p>" +
          '<button type="button" class="learn" id="emptyResetBtn">Reset All Filters</button>';
        liveGrid.appendChild(empty);
        empty.querySelector("#emptyResetBtn").addEventListener("click", resetAll);
        return;
      }

      items.forEach((item, idx) => {
        liveGrid.appendChild(createPropertyCard(item, idx * 40));
      });

      renderPaginationBar(
        paginationEl,
        total,
        PAGE_SIZE,
        currentPage,
        (nextPage) => {
          currentPage = nextPage;
          applyFilters(false);
          const catalogSection = document.getElementById("liveCatalog");
          if (catalogSection) {
            catalogSection.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      );
    }

    function resetAll() {
      if (locationInput) locationInput.value = "";
      if (priceInput) priceInput.value = "";
      if (bedsInput) bedsInput.value = "";
      document.querySelectorAll(".custom-dropdown").forEach((dd) => {
        const firstOpt = dd.querySelector(".dropdown-option");
        if (firstOpt) firstOpt.click();
      });
      activeType = "All";
      typePills.forEach((p) => p.classList.toggle("is-active", p.dataset.type === "All"));
      if (sortSelect) sortSelect.value = "featured";
      applyFilters(true);
    }

    typePills.forEach((pill) => {
      pill.addEventListener("click", function () {
        activeType = pill.getAttribute("data-type") || "All";
        typePills.forEach((p) => p.classList.toggle("is-active", p === pill));
        applyFilters(true);
      });
    });

    if (sortSelect) sortSelect.addEventListener("change", () => applyFilters(true));
    if (resetBtn) resetBtn.addEventListener("click", resetAll);
    if (priceInput) priceInput.addEventListener("change", () => applyFilters(true));
    if (bedsInput) bedsInput.addEventListener("change", () => applyFilters(true));
    if (locationInput) locationInput.addEventListener("input", () => applyFilters(true));

    if (searchForm) {
      searchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        applyFilters(true);
        liveGrid.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    document.querySelectorAll(".popular-item").forEach((cityCard) => {
      cityCard.addEventListener("click", function () {
        const city = cityCard.querySelector("h4");
        if (city && locationInput) {
          locationInput.value = city.textContent.trim();
          applyFilters(true);
          liveGrid.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get("q") && locationInput) locationInput.value = params.get("q");
    if (params.get("price") && priceInput) priceInput.value = params.get("price");
    if (params.get("beds") && bedsInput) bedsInput.value = params.get("beds");
    applyFilters(true);
  }

  /* ------------------------------------------------------------------------
     5. Dashboard Page Hydration (API-Backed Bids, Shortlist & Inquiries)
     ------------------------------------------------------------------------ */
  const dashShell = document.getElementById("dashboardShell");
  if (dashShell && api) {
    const dashTabs = document.querySelectorAll(".dash-tab");
    const savedListEl = document.getElementById("dashSavedList");
    const bidsListEl = document.getElementById("dashBidsList");
    const bidsPagEl = document.getElementById("dashBidsPagination");
    const inquiriesListEl = document.getElementById("dashInquiriesList");
    const statSaved = document.getElementById("statSavedCount");
    const statBids = document.getElementById("statBidsCount");
    const statInquiries = document.getElementById("statInquiriesCount");
    const welcomeText = document.getElementById("dashWelcomeText");
    const signOutBtn = document.getElementById("dashSignOutBtn");

    const BIDS_PER_PAGE = 4;
    let dashRole = "buyer";
    let bidsPage = 1;

    const session = readStorage("tcb_user_session", null);
    if (session && session.email) {
      if (welcomeText) {
        welcomeText.textContent = `Signed in as ${session.name} (${session.role} • ${session.email}).`;
      }
      if (signOutBtn) {
        signOutBtn.style.display = "inline-flex";
        signOutBtn.addEventListener("click", function () {
          try {
            localStorage.removeItem("tcb_user_session");
          } catch {}
          window.location.href = pageUrl("login.html");
        });
      }
      if (session.role === "Property Vendor") {
        dashRole = "vendor";
        dashTabs.forEach((t) =>
          t.classList.toggle("is-active", t.getAttribute("data-dash-role") === "vendor")
        );
      }
    }

    async function renderDashboard() {
      const [shortlistIds, bids, inquiries] = await Promise.all([
        api.getShortlist(),
        api.getBids(),
        api.getInquiries()
      ]);
      savedIdsCache = shortlistIds;

      const savedItems = shortlistIds
        .map((id) => CATALOG.find((c) => c.id === id))
        .filter(Boolean);

      if (statSaved) statSaved.textContent = String(savedItems.length);
      if (statBids) statBids.textContent = String(bids.length);
      if (statInquiries) statInquiries.textContent = String(inquiries.length);

      if (savedListEl) {
        savedListEl.innerHTML = "";
        if (savedItems.length === 0) {
          savedListEl.innerHTML =
            `<p style="font-size:0.9rem;color:var(--ink-secondary);">No saved properties yet. Browse the <a href="${pageUrl("practice.html")}" style="color:var(--bg-oxblood);font-weight:600;">Real Estate Marketplace</a> to add residences.</p>`;
        } else {
          savedItems.forEach((item) => {
            const row = document.createElement("div");
            row.className = "bid-row";
            row.innerHTML =
              `<div><h5>${item.title}</h5><p>${item.location} • ${formatAUD(item.price)}</p></div>` +
              `<button type="button" class="tcb" style="padding:7px 14px;">View</button>`;
            row.querySelector("button").addEventListener("click", () => openPropertyModal(item));
            savedListEl.appendChild(row);
          });
        }
      }

      if (bidsListEl) {
        bidsListEl.innerHTML = "";
        const totalBidPages = Math.max(1, Math.ceil(bids.length / BIDS_PER_PAGE));
        if (bidsPage > totalBidPages) bidsPage = totalBidPages;
        const start = (bidsPage - 1) * BIDS_PER_PAGE;
        const pageBids = bids.slice(start, start + BIDS_PER_PAGE);

        pageBids.forEach((bid) => {
          const row = document.createElement("div");
          row.className = "bid-row";
          const isAccepted = bid.status === "Accepted";
          row.innerHTML =
            `<div><h5>${bid.title}</h5><p>${bid.location} • Offer: <strong>${formatAUD(bid.amount)}</strong></p></div>` +
            `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">` +
            `  <span class="status-pill ${isAccepted ? "is-accepted" : ""}">${bid.status}</span>` +
            (dashRole === "vendor" && !isAccepted
              ? `<button type="button" class="learn accept-bid-btn" style="padding:6px 14px;font-size:0.76rem;">Accept</button>`
              : "") +
            (dashRole === "buyer" && !isAccepted
              ? `<button type="button" class="tcb withdraw-bid-btn" style="padding:5px 12px;font-size:0.74rem;">Withdraw</button>`
              : "") +
            `</div>`;
          const acceptBtn = row.querySelector(".accept-bid-btn");
          if (acceptBtn) {
            acceptBtn.addEventListener("click", async function () {
              await api.updateBidStatus(bid.id || bid.propertyId, "Accepted");
              if (window.TCBToast) window.TCBToast.show("Offer accepted for " + bid.title + ".");
              renderDashboard();
            });
          }
          const withdrawBtn = row.querySelector(".withdraw-bid-btn");
          if (withdrawBtn) {
            withdrawBtn.addEventListener("click", async function () {
              await api.deleteBid(bid.id || bid.propertyId);
              if (window.TCBToast) window.TCBToast.show("Offer withdrawn.");
              renderDashboard();
            });
          }
          bidsListEl.appendChild(row);
        });

        renderPaginationBar(
          bidsPagEl,
          bids.length,
          BIDS_PER_PAGE,
          bidsPage,
          (nextPage) => {
            bidsPage = nextPage;
            renderDashboard();
          }
        );
      }

      if (inquiriesListEl) {
        inquiriesListEl.innerHTML = "";
        if (inquiries.length === 0) {
          inquiriesListEl.innerHTML =
            `<p style="font-size:0.88rem;color:var(--ink-secondary);">No inquiries submitted yet. Visit <a href="${pageUrl("contact.html")}" style="color:var(--bg-oxblood);font-weight:600;">Contact Advisory</a> to submit one.</p>`;
        } else {
          inquiries.slice(0, 4).forEach((inq) => {
            const row = document.createElement("div");
            row.className = "bid-row";
            row.innerHTML =
              `<div><h5>${inq.id} • ${String(inq.type || "").toUpperCase()}</h5><p>${inq.office} Desk • ${inq.name}</p></div>` +
              `<span class="status-pill">Logged</span>`;
            inquiriesListEl.appendChild(row);
          });
        }
      }
    }

    dashTabs.forEach((tab) => {
      tab.addEventListener("click", function () {
        dashRole = tab.getAttribute("data-dash-role") || "buyer";
        dashTabs.forEach((t) => t.classList.toggle("is-active", t === tab));
        renderDashboard();
      });
    });

    renderDashboard();
  }
})();
