/**
 * TCB Realty — Unified Frontend API Client & Path Resolver
 * Connects to Node REST APIs (/api/*) when served over HTTP(S), with seamless
 * localStorage fallback when opened directly via file:///.
 */
(function () {
  const isPagesDir = window.location.pathname.includes("/pages/");
  const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";

  function resolveAsset(relPath) {
    if (!relPath) return "";
    if (/^(https?:|data:|\/|\.\.\/)/.test(relPath)) return relPath;
    return isPagesDir ? "../" + relPath : relPath;
  }

  function resolvePage(pageName) {
    if (pageName === "index.html") {
      return isPagesDir ? "../index.html" : "index.html";
    }
    return isPagesDir ? pageName : "pages/" + pageName;
  }

  const FALLBACK_CATALOG = [
    {
      id: "tcb-mosman-01",
      title: "Mosman Harbour Pavilion",
      location: "Mosman, Sydney NSW",
      region: "Sydney",
      price: 2850000,
      beds: 4,
      baths: 3,
      cars: 2,
      areaSqm: 680,
      area: "680 sqm",
      type: "Waterfront",
      badge: "Waterfront",
      image: "assets/p-4.png",
      description:
        "Elevated stone and glass harbourside sanctuary featuring panoramic water terraces, private mooring access, and seamless indoor-outdoor entertaining."
    },
    {
      id: "tcb-broadbeach-02",
      title: "Broadbeach Modernist Villa",
      location: "Broadbeach, Gold Coast QLD",
      region: "Queensland",
      price: 1920000,
      beds: 4,
      baths: 3,
      cars: 2,
      areaSqm: 540,
      area: "540 sqm",
      type: "Villa",
      badge: "Featured",
      image: "assets/f-4.png",
      description:
        "Architectural twin-pavilion residence with frameless glass balustrades, cantilevered balconies, and sun-drenched coastal proportions."
    },
    {
      id: "tcb-bowral-03",
      title: "Bowral Heritage Manor",
      location: "Bowral, Southern Highlands NSW",
      region: "New South Wales",
      price: 1640000,
      beds: 5,
      baths: 4,
      cars: 3,
      areaSqm: 1420,
      area: "1,420 sqm",
      type: "Estate",
      badge: "Estate",
      image: "assets/p-5.png",
      description:
        "Private landscaped estate framed by mature cold-climate gardens, arched conservatory windows, and manicured entertaining lawns."
    },
    {
      id: "tcb-newfarm-04",
      title: "New Farm Maple Residence",
      location: "New Farm, Brisbane QLD",
      region: "Brisbane",
      price: 1380000,
      beds: 3,
      baths: 2,
      cars: 2,
      areaSqm: 460,
      area: "460 sqm",
      type: "Villa",
      badge: "Adored",
      image: "assets/p-6.png",
      description:
        "Warm craftsman-inspired family home set behind established maple trees with timber verandahs, bespoke joinery, and twilight garden lighting."
    },
    {
      id: "tcb-bondi-05",
      title: "Bondi Coastal Minimalist",
      location: "North Bondi, Sydney NSW",
      region: "Sydney",
      price: 2450000,
      beds: 3,
      baths: 3,
      cars: 2,
      areaSqm: 390,
      area: "390 sqm",
      type: "Architectural",
      badge: "Architectural",
      image: "assets/f-2.png",
      description:
        "Sculptural white-brick coastal residence captured in crisp ocean light, featuring wraparound steel terraces and curved glazing."
    },
    {
      id: "tcb-cottesloe-06",
      title: "Cottesloe Sunset Terrace",
      location: "Cottesloe, Perth WA",
      region: "Perth",
      price: 1750000,
      beds: 4,
      baths: 3,
      cars: 2,
      areaSqm: 520,
      area: "520 sqm",
      type: "Waterfront",
      badge: "Coastal",
      image: "assets/q-2.png",
      description:
        "West-facing limestone coastal residence steps from the shoreline, curated for year-round sunset entertaining."
    },
    {
      id: "tcb-toorak-07",
      title: "Toorak Courtyard Sanctuary",
      location: "Toorak, Melbourne VIC",
      region: "Melbourne",
      price: 3150000,
      beds: 4,
      baths: 4,
      cars: 3,
      areaSqm: 740,
      area: "740 sqm",
      type: "Estate",
      badge: "Prestige",
      image: "assets/q-3.png",
      description:
        "Discreet tree-lined residence combining museum-grade interior finishes with north-facing courtyard gardens and private study."
    },
    {
      id: "tcb-noosa-08",
      title: "Noosa Heads Poolside Haven",
      location: "Noosa Heads, Queensland",
      region: "Queensland",
      price: 940000,
      beds: 2,
      baths: 2,
      cars: 1,
      areaSqm: 310,
      area: "310 sqm",
      type: "Villa",
      badge: "New",
      image: "assets/ma-1.png",
      description:
        "Turnkey coastal retreat offering resort-style poolside living within minutes of Hastings Street and national park trails."
    },
    {
      id: "tcb-paddington-09",
      title: "Paddington Gallery Residence",
      location: "Paddington, Sydney NSW",
      region: "Sydney",
      price: 1201000,
      beds: 3,
      baths: 2,
      cars: 1,
      areaSqm: 285,
      area: "285 sqm",
      type: "Architectural",
      badge: "New",
      image: "assets/ma-2.png",
      description:
        "Light-filled terrace transformation pairing gallery-white walls with a private plunge pool and designer kitchen."
    },
    {
      id: "tcb-brighton-10",
      title: "Brighton Glass Pavilion",
      location: "Brighton, Melbourne VIC",
      region: "Melbourne",
      price: 485000,
      beds: 1,
      baths: 1,
      cars: 1,
      areaSqm: 145,
      area: "145 sqm",
      type: "Architectural",
      badge: "Entry Luxury",
      image: "assets/ma-3.png",
      description:
        "Boutique garden apartment featuring floor-to-ceiling glazing, natural oak floors, and private bayside courtyard."
    },
    {
      id: "tcb-ascot-11",
      title: "Ascot Elevated Residence",
      location: "Ascot, Brisbane QLD",
      region: "Brisbane",
      price: 890000,
      beds: 3,
      baths: 2,
      cars: 2,
      areaSqm: 410,
      area: "410 sqm",
      type: "Estate",
      badge: "New",
      image: "assets/ma-4.png",
      description:
        "Elevated hillside residence enjoying city skyline breezes, wide entertainer decks, and dual-living flexibility."
    },
    {
      id: "tcb-vaucluse-12",
      title: "Vaucluse Ridge Estate",
      location: "Vaucluse, Sydney NSW",
      region: "Sydney",
      price: 3650000,
      beds: 5,
      baths: 4,
      cars: 3,
      areaSqm: 890,
      area: "890 sqm",
      type: "Waterfront",
      badge: "Weekly Highlight",
      image: "assets/new.jpg",
      description:
        "Signature ridge-top architectural home offering sweeping ocean-to-harbour vistas, wine cellar, and heated infinity pool."
    }
  ];

  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLocal(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  async function apiFetch(path, options = {}) {
    if (!isHttp) throw new Error("Offline file mode");
    const headers = Object.assign(
      { "Content-Type": "application/json" },
      options.headers || {}
    );
    const session = readLocal("tcb_user_session", null);
    if (session && session.token) {
      headers.Authorization = "Bearer " + session.token;
    }
    const res = await fetch(path, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || "Request failed");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function matchesPriceRange(price, range) {
    if (!range) return true;
    if (range === "0-500k") return price <= 500000;
    if (range === "500k-1m") return price >= 500000 && price <= 1000000;
    if (range === "1m-2m") return price > 1000000 && price <= 2000000;
    if (range === "2m+") return price > 2000000;
    return true;
  }

  window.TCBApi = {
    resolveAsset,
    resolvePage,
    FALLBACK_CATALOG,

    async getListings(params = {}) {
      const qs = new URLSearchParams();
      if (params.q) qs.set("q", params.q);
      if (params.price) qs.set("price", params.price);
      if (params.beds) qs.set("beds", String(params.beds));
      if (params.type && params.type !== "All") qs.set("type", params.type);
      if (params.sort) qs.set("sort", params.sort);
      qs.set("page", String(params.page || 1));
      qs.set("limit", String(params.limit || 6));

      try {
        return await apiFetch("/api/listings?" + qs.toString());
      } catch {
        const q = (params.q || "").trim().toLowerCase();
        const minBeds = Number(params.beds || 0);
        const sortBy = params.sort || "featured";
        let filtered = FALLBACK_CATALOG.filter((item) => {
          const textMatch =
            !q ||
            item.location.toLowerCase().includes(q) ||
            item.region.toLowerCase().includes(q) ||
            item.title.toLowerCase().includes(q);
          const priceMatch = matchesPriceRange(item.price, params.price);
          const bedsMatch = !minBeds || item.beds >= minBeds;
          const typeMatch = !params.type || params.type === "All" || item.type === params.type;
          return textMatch && priceMatch && bedsMatch && typeMatch;
        });
        if (sortBy === "price-asc") filtered.sort((a, b) => a.price - b.price);
        else if (sortBy === "price-desc") filtered.sort((a, b) => b.price - a.price);
        else if (sortBy === "beds-desc") filtered.sort((a, b) => b.beds - a.beds);

        const limit = Number(params.limit || 6);
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const page = Math.min(Number(params.page || 1), totalPages);
        const start = (page - 1) * limit;
        return { items: filtered.slice(start, start + limit), total, page, limit, totalPages };
      }
    },

    async getShortlist() {
      try {
        const data = await apiFetch("/api/shortlist");
        writeLocal("tcb_saved_listings", data.ids || []);
        return data.ids || [];
      } catch {
        return readLocal("tcb_saved_listings", []);
      }
    },

    async toggleShortlist(propertyId) {
      try {
        const data = await apiFetch("/api/shortlist/toggle", {
          method: "POST",
          body: JSON.stringify({ propertyId })
        });
        writeLocal("tcb_saved_listings", data.ids || []);
        return data;
      } catch {
        const ids = readLocal("tcb_saved_listings", []);
        const idx = ids.indexOf(propertyId);
        let saved = false;
        if (idx >= 0) ids.splice(idx, 1);
        else {
          ids.push(propertyId);
          saved = true;
        }
        writeLocal("tcb_saved_listings", ids);
        return { saved, ids };
      }
    },

    async getBids() {
      try {
        const data = await apiFetch("/api/bids");
        writeLocal("tcb_client_bids", data.bids || []);
        return data.bids || [];
      } catch {
        return readLocal("tcb_client_bids", [
          {
            id: "bid-1001",
            propertyId: "tcb-mosman-01",
            title: "Mosman Harbour Pavilion",
            location: "Mosman, Sydney NSW",
            amount: 2790000,
            status: "Under Review",
            date: "Active Campaign"
          },
          {
            id: "bid-1002",
            propertyId: "tcb-broadbeach-02",
            title: "Broadbeach Modernist Villa",
            location: "Broadbeach, Gold Coast QLD",
            amount: 1920000,
            status: "Accepted",
            date: "Private Treaty"
          }
        ]);
      }
    },

    async submitBid(payload) {
      try {
        const data = await apiFetch("/api/bids", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        writeLocal("tcb_client_bids", data.bids || []);
        return data;
      } catch {
        const bids = await this.getBids();
        const existing = bids.find((b) => b.propertyId === payload.propertyId);
        if (existing) {
          existing.amount = payload.amount;
          existing.date = "Updated Just Now";
        } else {
          bids.unshift({
            id: "bid-" + Date.now(),
            propertyId: payload.propertyId,
            title: payload.title,
            location: payload.location,
            amount: payload.amount,
            status: "Submitted",
            date: "Just Now"
          });
        }
        writeLocal("tcb_client_bids", bids);
        return { bids };
      }
    },

    async updateBidStatus(bidId, status) {
      try {
        const data = await apiFetch("/api/bids/" + encodeURIComponent(bidId), {
          method: "PATCH",
          body: JSON.stringify({ status })
        });
        writeLocal("tcb_client_bids", data.bids || []);
        return data;
      } catch {
        const bids = await this.getBids();
        const target = bids.find((b) => b.id === bidId || b.propertyId === bidId);
        if (target) target.status = status;
        writeLocal("tcb_client_bids", bids);
        return { bids };
      }
    },

    async deleteBid(bidId) {
      try {
        const data = await apiFetch("/api/bids/" + encodeURIComponent(bidId), {
          method: "DELETE"
        });
        writeLocal("tcb_client_bids", data.bids || []);
        return data;
      } catch {
        const bids = (await this.getBids()).filter(
          (b) => b.id !== bidId && b.propertyId !== bidId
        );
        writeLocal("tcb_client_bids", bids);
        return { bids };
      }
    },

    async getInquiries() {
      try {
        const data = await apiFetch("/api/inquiries");
        writeLocal("tcb_inquiries", data.inquiries || []);
        return data.inquiries || [];
      } catch {
        return readLocal("tcb_inquiries", []);
      }
    },

    async submitInquiry(payload) {
      try {
        const data = await apiFetch("/api/inquiries", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const list = readLocal("tcb_inquiries", []);
        list.unshift(data.inquiry);
        writeLocal("tcb_inquiries", list);
        return data.inquiry;
      } catch (err) {
        if (err.status && err.status >= 400 && err.status < 500) throw err;
        const inquiry = {
          id: "TCB-" + String(Math.floor(1000 + Math.random() * 9000)),
          type: payload.type,
          name: payload.firstName + " " + payload.lastName,
          email: payload.email,
          phone: payload.phone,
          office: payload.office,
          method: payload.method,
          message: payload.message,
          createdAt: new Date().toISOString()
        };
        const list = readLocal("tcb_inquiries", []);
        list.unshift(inquiry);
        writeLocal("tcb_inquiries", list);
        return inquiry;
      }
    },

    async subscribeNewsletter(email) {
      try {
        return await apiFetch("/api/newsletter", {
          method: "POST",
          body: JSON.stringify({ email })
        });
      } catch (err) {
        if (err.status && err.status >= 400 && err.status < 500) throw err;
        return { subscribed: true, email };
      }
    },

    async register(payload) {
      try {
        const data = await apiFetch("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const session = Object.assign({}, data.user, { token: data.token });
        writeLocal("tcb_user_session", session);
        return session;
      } catch (err) {
        if (err.status && err.status >= 400 && err.status < 500) throw err;
        const session = {
          name: payload.name,
          email: payload.email,
          role: payload.role
        };
        writeLocal("tcb_user_session", session);
        return session;
      }
    },

    async login(payload) {
      try {
        const data = await apiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const session = Object.assign({}, data.user, { token: data.token });
        writeLocal("tcb_user_session", session);
        return session;
      } catch (err) {
        if (err.status && err.status >= 400 && err.status < 500) throw err;
        const session = {
          name: payload.email.split("@")[0],
          email: payload.email,
          role: payload.role
        };
        writeLocal("tcb_user_session", session);
        return session;
      }
    },

    async forgotPassword(email) {
      try {
        return await apiFetch("/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email })
        });
      } catch (err) {
        if (err.status && err.status >= 400 && err.status < 500) throw err;
        return { sent: true, message: `Reset instructions prepared for ${email}.` };
      }
    },

    async estimateValuation(payload) {
      try {
        return await apiFetch("/api/valuation", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      } catch {
        const basePerSqm = {
          Sydney: 4200,
          Melbourne: 3600,
          Brisbane: 2900,
          "Gold Coast": 3100,
          Perth: 2700,
          "Southern Highlands": 2400
        }[payload.region] || 3000;
        const mult = {
          Waterfront: 1.28,
          Architectural: 1.16,
          Estate: 1.12,
          Villa: 1.05
        }[payload.type] || 1.0;
        const midpoint = Math.round(
          (Number(payload.areaSqm || 350) * basePerSqm +
            Number(payload.beds || 3) * 145000 +
            Number(payload.baths || 2) * 75000) *
            mult
        );
        return {
          region: payload.region,
          style: payload.type,
          beds: payload.beds,
          baths: payload.baths,
          areaSqm: payload.areaSqm,
          lowEstimate: Math.round(midpoint * 0.93),
          midpoint,
          highEstimate: Math.round(midpoint * 1.07)
        };
      }
    }
  };
})();
