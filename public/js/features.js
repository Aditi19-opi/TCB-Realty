/**
 * TCB Realty — Enhanced UI Features & Logic Module
 * Includes:
 * 1. Global Toast Notification System (window.TCBToast)
 * 2. Side-by-Side Property Comparison Dock & Modal (window.TCBCompare)
 * 3. Instant Property Valuation Estimator Modal (window.TCBValuation)
 * 4. Global Command Palette / Quick Search (Ctrl+K / Cmd+K)
 */
(function () {
  const api = window.TCBApi;

  function formatAUD(n) {
    return "$" + Number(n).toLocaleString("en-US");
  }

  /* ------------------------------------------------------------------------
     1. Toast Notification System
     ------------------------------------------------------------------------ */
  let toastStack = null;

  function ensureToastStack() {
    if (toastStack) return toastStack;
    toastStack = document.createElement("div");
    toastStack.className = "tcb-toast-stack";
    toastStack.setAttribute("aria-live", "polite");
    document.body.appendChild(toastStack);
    return toastStack;
  }

  window.TCBToast = {
    show(message, iconClass = "fa-circle-check") {
      const stack = ensureToastStack();
      const toast = document.createElement("div");
      toast.className = "tcb-toast";
      toast.innerHTML = `<i class="fa-solid ${iconClass}"></i><span>${message}</span>`;
      stack.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(8px)";
        setTimeout(() => toast.remove(), 220);
      }, 3200);
    }
  };

  /* ------------------------------------------------------------------------
     2. Side-by-Side Property Comparison (Persisted, Dock, Toolbar Tab & Modal)
     ------------------------------------------------------------------------ */
  const STORAGE_COMPARE = "tcb_compare_listings";
  let compareIds = [];
  try {
    const raw = localStorage.getItem(STORAGE_COMPARE);
    if (raw) compareIds = JSON.parse(raw).slice(0, 3);
  } catch {}

  let compareDock = null;
  let compareModal = null;

  function saveCompareIds() {
    try {
      localStorage.setItem(STORAGE_COMPARE, JSON.stringify(compareIds));
    } catch {}
  }

  function ensureCompareDock() {
    if (compareDock) return;
    compareDock = document.createElement("div");
    compareDock.className = "compare-dock";
    compareDock.id = "compareDock";
    compareDock.innerHTML =
      '<span style="font-size:0.82rem;font-weight:600;"><i class="fa-solid fa-scale-balanced" style="color:var(--accent-gold);margin-right:8px;"></i><span id="compareCountText">0</span> selected</span>' +
      '<div style="display:flex;gap:8px;align-items:center;">' +
      '  <button type="button" class="learn" id="openCompareBtn" style="padding:7px 14px;background:var(--accent-gold);color:var(--bg-dark);">Compare</button>' +
      '  <button type="button" class="tcb" id="clearCompareBtn" style="padding:6px 12px;color:#fff;border-color:rgba(255,255,255,0.25);">Clear</button>' +
      "</div>";
    document.body.appendChild(compareDock);

    compareDock.querySelector("#clearCompareBtn").addEventListener("click", () => {
      compareIds.length = 0;
      saveCompareIds();
      syncCompareUI();
    });

    compareDock.querySelector("#openCompareBtn").addEventListener("click", openCompareModal);
  }

  function syncCompareUI() {
    ensureCompareDock();
    const countEl = document.getElementById("compareCountText");
    if (countEl) {
      countEl.textContent = `${compareIds.length}/3`;
    }
    const toolbarCount = document.getElementById("toolbarCompareCount");
    const toolbarTab = document.getElementById("toolbarCompareTab");
    if (toolbarCount) toolbarCount.textContent = String(compareIds.length);
    if (toolbarTab) toolbarTab.classList.toggle("has-items", compareIds.length > 0);

    compareDock.classList.toggle("is-visible", compareIds.length > 0);
    document.querySelectorAll(".card-compare-btn").forEach((btn) => {
      const id = btn.getAttribute("data-compare-id");
      const active = compareIds.includes(id);
      btn.classList.toggle("is-selected", active);
      btn.textContent = active ? "Comparing" : "+ Compare";
    });
  }

  function toggleCompare(id) {
    const idx = compareIds.indexOf(id);
    if (idx >= 0) {
      compareIds.splice(idx, 1);
    } else {
      if (compareIds.length >= 3) {
        window.TCBToast.show("Compare up to 3 residences at once.", "fa-circle-info");
        return;
      }
      compareIds.push(id);
      window.TCBToast.show("Added to side-by-side comparison.", "fa-scale-balanced");
    }
    saveCompareIds();
    syncCompareUI();
  }

  function renderCompareContents() {
    const catalog = (api && api.FALLBACK_CATALOG) || [];
    const items = compareIds.map((id) => catalog.find((c) => c.id === id)).filter(Boolean);
    const wrap = document.getElementById("compareTableWrap");
    const mobileWrap = document.getElementById("compareMobileCards");
    if (!wrap || !mobileWrap) return;

    if (items.length === 0) {
      const emptyHtml =
        '<div style="text-align:center;padding:36px 16px;">' +
        '  <i class="fa-solid fa-scale-balanced" style="font-size:2rem;color:var(--accent-gold);margin-bottom:12px;"></i>' +
        '  <h4 style="margin-bottom:6px;">No residences selected to compare</h4>' +
        '  <p style="font-size:0.88rem;color:var(--ink-secondary);">Tap "+ Compare" on up to 3 property cards to analyze price, area, and specs side by side.</p>' +
        "</div>";
      wrap.innerHTML = emptyHtml;
      mobileWrap.innerHTML = emptyHtml;
      return;
    }

    const bestValueItem = items
      .filter((i) => i.areaSqm > 0)
      .sort((a, b) => a.price / a.areaSqm - b.price / b.areaSqm)[0];

    const rows = [
      { label: "Location", render: (i) => i.location },
      { label: "Guide Price", render: (i) => `<strong>${formatAUD(i.price)}</strong>` },
      { label: "Style", render: (i) => i.type },
      { label: "Bedrooms", render: (i) => `${i.beds} Beds` },
      { label: "Bathrooms", render: (i) => `${i.baths} Baths` },
      { label: "Parking", render: (i) => `${i.cars} Cars` },
      { label: "Floor / Land", render: (i) => i.area },
      {
        label: "Est. Price / sqm",
        render: (i) => {
          const val = i.areaSqm ? formatAUD(Math.round(i.price / i.areaSqm)) + "/sqm" : "—";
          const isBest = items.length > 1 && bestValueItem && bestValueItem.id === i.id;
          return isBest ? `${val}<span class="compare-best-tag">Best Value</span>` : val;
        }
      }
    ];

    let html = '<table class="compare-table"><thead><tr><th>Property</th>';
    items.forEach((i) => {
      const thumb = api ? api.resolveAsset(i.image) : i.image;
      html +=
        `<th><div class="compare-col-head">` +
        `  <div class="compare-col-thumb"><img src="${thumb}" alt="${i.title}" />` +
        `    <button type="button" class="compare-remove-btn" data-remove-compare="${i.id}" aria-label="Remove ${i.title}"><i class="fa-solid fa-xmark"></i></button>` +
        `  </div>` +
        `  <span>${i.title}</span>` +
        `</div></th>`;
    });
    html += "</tr></thead><tbody>";
    rows.forEach((r) => {
      html += `<tr><td style="font-weight:600;color:var(--ink-secondary);">${r.label}</td>`;
      items.forEach((i) => {
        html += `<td>${r.render(i)}</td>`;
      });
      html += "</tr>";
    });
    html += '<tr><td></td>';
    items.forEach((i) => {
      html += `<td><button type="button" class="learn compare-inspect-btn" data-inspect-id="${i.id}" style="padding:7px 14px;">Inspect / Offer</button></td>`;
    });
    html += "</tr></tbody></table>";
    wrap.innerHTML = html;

    // Responsive mobile comparison cards
    mobileWrap.innerHTML = "";
    items.forEach((i) => {
      const thumb = api ? api.resolveAsset(i.image) : i.image;
      const isBest = items.length > 1 && bestValueItem && bestValueItem.id === i.id;
      const ppsqm = i.areaSqm ? formatAUD(Math.round(i.price / i.areaSqm)) + "/sqm" : "—";
      const card = document.createElement("div");
      card.className = "compare-mobile-card";
      card.innerHTML =
        `<div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">` +
        `  <img src="${thumb}" alt="${i.title}" style="width:76px;height:62px;object-fit:cover;border-radius:8px;flex-shrink:0;" />` +
        `  <div style="flex:1;min-width:0;">` +
        `    <h4 style="font-size:0.95rem;">${i.title}</h4>` +
        `    <p style="font-size:0.78rem;color:var(--ink-secondary);">${i.location}</p>` +
        `  </div>` +
        `  <button type="button" class="shortlist-remove" data-remove-compare="${i.id}" aria-label="Remove"><i class="fa-solid fa-xmark"></i></button>` +
        `</div>` +
        `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:0.8rem;margin-bottom:10px;">` +
        `  <div><strong>Price:</strong> ${formatAUD(i.price)}</div>` +
        `  <div><strong>$/sqm:</strong> ${ppsqm}${isBest ? '<span class="compare-best-tag">Best</span>' : ""}</div>` +
        `  <div><strong>Layout:</strong> ${i.beds}bd • ${i.baths}ba • ${i.cars}car</div>` +
        `  <div><strong>Area:</strong> ${i.area} (${i.type})</div>` +
        `</div>` +
        `<button type="button" class="learn compare-inspect-btn" data-inspect-id="${i.id}" style="width:100%;padding:8px 14px;">Inspect / Offer</button>`;
      mobileWrap.appendChild(card);
    });

    compareModal.querySelectorAll("[data-remove-compare]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-remove-compare");
        compareIds = compareIds.filter((c) => c !== id);
        saveCompareIds();
        syncCompareUI();
        renderCompareContents();
      });
    });

    compareModal.querySelectorAll(".compare-inspect-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-inspect-id");
        compareModal.classList.remove("is-open");
        if (window.TCBOpenPropertyById) {
          window.TCBOpenPropertyById(id);
        }
      });
    });
  }

  function openCompareModal() {
    if (!compareModal) {
      compareModal = document.createElement("div");
      compareModal.className = "tcb-modal-backdrop";
      compareModal.id = "compareModalBackdrop";
      compareModal.innerHTML =
        '<div class="tcb-modal" role="dialog" aria-modal="true" style="padding:clamp(18px,3vw,28px);">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">' +
        '    <div><span class="eyebrow">Side-by-Side Analysis</span><h3 style="font-family:var(--font-display);font-size:1.85rem;">Property Comparison</h3></div>' +
        '    <button type="button" class="tcb-modal-close" style="position:static;" aria-label="Close comparison"><i class="fa-solid fa-xmark"></i></button>' +
        "  </div>" +
        '  <div class="compare-table-wrap" id="compareTableWrap"></div>' +
        '  <div class="compare-mobile-cards" id="compareMobileCards"></div>' +
        "</div>";
      document.body.appendChild(compareModal);
      compareModal.querySelector(".tcb-modal-close").addEventListener("click", () => {
        compareModal.classList.remove("is-open");
      });
      compareModal.addEventListener("click", (e) => {
        if (e.target === compareModal) compareModal.classList.remove("is-open");
      });
    }

    renderCompareContents();
    compareModal.classList.add("is-open");
  }

  const toolbarCompareTab = document.getElementById("toolbarCompareTab");
  if (toolbarCompareTab) {
    toolbarCompareTab.addEventListener("click", openCompareModal);
  }

  syncCompareUI();

  window.TCBCompare = {
    attachToCard(card, propertyId) {
      if (!card || card.querySelector(".card-compare-btn")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card-compare-btn" + (compareIds.includes(propertyId) ? " is-selected" : "");
      btn.setAttribute("data-compare-id", propertyId);
      btn.textContent = compareIds.includes(propertyId) ? "Comparing" : "+ Compare";
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleCompare(propertyId);
      });
      card.appendChild(btn);
    },
    sync: syncCompareUI,
    open: openCompareModal
  };

  /* ------------------------------------------------------------------------
     3. Instant Property Valuation Modal (POST /api/valuation)
     ------------------------------------------------------------------------ */
  let valuationModal = null;

  function openValuationModal() {
    if (!valuationModal) {
      valuationModal = document.createElement("div");
      valuationModal.className = "tcb-modal-backdrop";
      valuationModal.id = "valuationModalBackdrop";
      valuationModal.innerHTML =
        '<div class="tcb-modal" role="dialog" aria-modal="true" style="max-width:560px;padding:30px;">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;">' +
        '    <div><span class="eyebrow">Advisory Estimator</span><h3 style="font-family:var(--font-display);font-size:1.9rem;">Instant Property Valuation</h3></div>' +
        '    <button type="button" class="tcb-modal-close" style="position:static;" aria-label="Close valuation"><i class="fa-solid fa-xmark"></i></button>' +
        "  </div>" +
        '  <p style="font-size:0.88rem;color:var(--ink-secondary);margin:8px 0 18px;">Estimate an indicative Australian market range powered by our valuation endpoint.</p>' +
        '  <form id="valuationForm" class="grid-input" style="margin-top:0;">' +
        '    <div class="field-wrap"><label style="font-size:0.75rem;font-weight:600;">Region</label>' +
        '      <select id="valRegion" style="padding:10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-warm);">' +
        '        <option>Sydney</option><option>Melbourne</option><option>Brisbane</option><option>Gold Coast</option><option>Perth</option><option>Southern Highlands</option>' +
        "      </select></div>" +
        '    <div class="field-wrap"><label style="font-size:0.75rem;font-weight:600;">Property Style</label>' +
        '      <select id="valType" style="padding:10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-warm);">' +
        '        <option>Waterfront</option><option>Architectural</option><option>Estate</option><option>Villa</option>' +
        "      </select></div>" +
        '    <div class="field-wrap"><label style="font-size:0.75rem;font-weight:600;">Bedrooms</label>' +
        '      <input id="valBeds" type="number" min="1" max="10" value="4" /></div>' +
        '    <div class="field-wrap"><label style="font-size:0.75rem;font-weight:600;">Bathrooms</label>' +
        '      <input id="valBaths" type="number" min="1" max="10" value="3" /></div>' +
        '    <div class="field-wrap" style="grid-column:1 / -1;"><label style="font-size:0.75rem;font-weight:600;">Area (sqm)</label>' +
        '      <input id="valArea" type="number" min="60" max="10000" value="520" /></div>' +
        '    <div style="grid-column:1 / -1;"><button type="submit" class="learn" style="width:100%;">Calculate Estimate</button></div>' +
        "  </form>" +
        '  <div class="valuation-result-box" id="valOutput" style="display:none;"></div>' +
        "</div>";
      document.body.appendChild(valuationModal);

      valuationModal.querySelector(".tcb-modal-close").addEventListener("click", () => {
        valuationModal.classList.remove("is-open");
      });
      valuationModal.addEventListener("click", (e) => {
        if (e.target === valuationModal) valuationModal.classList.remove("is-open");
      });

      valuationModal.querySelector("#valuationForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!api) return;
        const result = await api.estimateValuation({
          region: document.getElementById("valRegion").value,
          type: document.getElementById("valType").value,
          beds: Number(document.getElementById("valBeds").value),
          baths: Number(document.getElementById("valBaths").value),
          areaSqm: Number(document.getElementById("valArea").value)
        });
        const out = document.getElementById("valOutput");
        out.style.display = "block";
        out.innerHTML =
          `<span style="font-size:0.75rem;letter-spacing:0.12em;text-transform:uppercase;opacity:0.8;">Estimated Range (${result.region} • ${result.style})</span>` +
          `<strong>${formatAUD(result.lowEstimate)} – ${formatAUD(result.highEstimate)}</strong>` +
          `<span style="font-size:0.8rem;opacity:0.75;">Indicative Midpoint: ${formatAUD(result.midpoint)}</span>`;
      });
    }
    valuationModal.classList.add("is-open");
  }

  window.TCBValuation = { open: openValuationModal };

  /* ------------------------------------------------------------------------
     4. Global Command Palette (Ctrl+K / Cmd+K & Navbar Quick Search)
     ------------------------------------------------------------------------ */
  let cmdBackdrop = null;

  function buildCommandItems() {
    const pages = [
      { label: "Home", tag: "Page", url: api.resolvePage("index.html") },
      { label: "Real Estate Marketplace", tag: "Page", url: api.resolvePage("practice.html") },
      { label: "Luxury Marketplace", tag: "Page", url: api.resolvePage("trial.html") },
      { label: "Our Story", tag: "About", url: api.resolvePage("about.html") },
      { label: "Our People", tag: "About", url: api.resolvePage("people.html") },
      { label: "Our Services", tag: "About", url: api.resolvePage("service.html") },
      { label: "International Services", tag: "About", url: api.resolvePage("inter.html") },
      { label: "TCB Studios", tag: "Media", url: api.resolvePage("tcb.html") },
      { label: "Concierge", tag: "Service", url: api.resolvePage("concierge.html") },
      { label: "Contact & Appraisals", tag: "Advisory", url: api.resolvePage("contact.html") },
      { label: "Client & Vendor Portal", tag: "Auth", url: api.resolvePage("login.html") },
      { label: "Live Bidding Dashboard", tag: "Portal", url: api.resolvePage("dashboard.html") }
    ];
    const actions = [
      { label: "Instant Property Valuation Estimator", tag: "Tool", action: openValuationModal }
    ];
    const props = (api.FALLBACK_CATALOG || []).map((p) => ({
      label: `${p.title} (${formatAUD(p.price)})`,
      tag: p.region,
      url: api.resolvePage("practice.html") + "?q=" + encodeURIComponent(p.region)
    }));
    return [...actions, ...pages, ...props];
  }

  function openCommandPalette() {
    if (!cmdBackdrop) {
      cmdBackdrop = document.createElement("div");
      cmdBackdrop.className = "cmd-backdrop";
      cmdBackdrop.id = "cmdPaletteBackdrop";
      cmdBackdrop.innerHTML =
        '<div class="cmd-box" role="dialog" aria-modal="true" aria-label="Quick navigation search">' +
        '  <div class="cmd-input-row">' +
        '    <i class="fa-solid fa-magnifying-glass"></i>' +
        '    <input type="text" id="cmdSearchInput" placeholder="Jump to a page, suburb, or valuation tool..." />' +
        '    <span style="font-size:0.72rem;color:var(--ink-muted);">ESC</span>' +
        "  </div>" +
        '  <div class="cmd-results" id="cmdResults"></div>' +
        "</div>";
      document.body.appendChild(cmdBackdrop);

      const input = cmdBackdrop.querySelector("#cmdSearchInput");
      const resultsEl = cmdBackdrop.querySelector("#cmdResults");
      const allItems = buildCommandItems();

      function renderCmd(q) {
        const term = (q || "").trim().toLowerCase();
        const matches = allItems.filter(
          (i) => !term || i.label.toLowerCase().includes(term) || i.tag.toLowerCase().includes(term)
        );
        resultsEl.innerHTML = "";
        matches.slice(0, 9).forEach((item) => {
          const row = document.createElement("div");
          row.className = "cmd-item";
          row.innerHTML = `<span>${item.label}</span><span class="cmd-tag">${item.tag}</span>`;
          row.addEventListener("click", () => {
            cmdBackdrop.classList.remove("is-open");
            if (item.action) item.action();
            else if (item.url) window.location.href = item.url;
          });
          resultsEl.appendChild(row);
        });
      }

      input.addEventListener("input", () => renderCmd(input.value));
      cmdBackdrop.addEventListener("click", (e) => {
        if (e.target === cmdBackdrop) cmdBackdrop.classList.remove("is-open");
      });
      renderCmd("");
    }
    cmdBackdrop.classList.add("is-open");
    setTimeout(() => {
      const inp = document.getElementById("cmdSearchInput");
      if (inp) {
        inp.value = "";
        inp.dispatchEvent(new Event("input"));
        inp.focus();
      }
    }, 40);
  }

  // Inject quick-search trigger into navbar actions
  const navActions = document.querySelector(".nav-actions");
  if (navActions && !document.getElementById("navCmdTrigger")) {
    const cmdBtn = document.createElement("button");
    cmdBtn.type = "button";
    cmdBtn.id = "navCmdTrigger";
    cmdBtn.className = "nav-cmd-btn";
    cmdBtn.setAttribute("aria-label", "Quick Search");
    cmdBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i><span class="nav-cmd-kbd">Ctrl K</span>';
    cmdBtn.addEventListener("click", openCommandPalette);
    navActions.insertBefore(cmdBtn, navActions.firstChild);
  }

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openCommandPalette();
    } else if (e.key === "Escape") {
      if (cmdBackdrop) cmdBackdrop.classList.remove("is-open");
      if (compareModal) compareModal.classList.remove("is-open");
      if (valuationModal) valuationModal.classList.remove("is-open");
    }
  });

  // Add subtle "Estimate Value" button inside .request appraisal banner
  document.querySelectorAll(".request-flex-column").forEach((col) => {
    if (col.querySelector(".open-valuation-btn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tcb open-valuation-btn";
    btn.style.marginLeft = "10px";
    btn.style.color = "#ffffff";
    btn.style.borderColor = "rgba(255,255,255,0.35)";
    btn.textContent = "Instant Estimate";
    btn.addEventListener("click", openValuationModal);
    col.appendChild(btn);
  });
})();
