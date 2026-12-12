import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  EMAIL_REGEX,
  hashPassword,
  readJson,
  sanitizeText,
  signToken,
  verifyPassword,
  verifyToken,
  writeJson
} from "./utils/storage.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const LISTINGS_PATH = path.join(__dirname, "data", "listings.json");
const STORE_PATH = path.join(__dirname, "data", "store.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function matchesPriceRange(price, range) {
  if (!range) return true;
  if (range === "0-500k") return price <= 500000;
  if (range === "500k-1m") return price >= 500000 && price <= 1000000;
  if (range === "1m-2m") return price > 1000000 && price <= 2000000;
  if (range === "2m+") return price > 2000000;
  return true;
}

function getStore() {
  return readJson(STORE_PATH, {
    shortlist: [],
    bids: [],
    inquiries: [],
    newsletter: [],
    users: []
  });
}

function saveStore(store) {
  writeJson(STORE_PATH, store);
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    const pathname = decodeURIComponent(reqUrl.pathname);
    const method = (req.method || "GET").toUpperCase();

    /* ----------------------------------------------------------------------
       1. REST API ROUTES
       ---------------------------------------------------------------------- */
    if (pathname.startsWith("/api/")) {
      try {
        // Health check
        if (method === "GET" && pathname === "/api/health") {
          const listings = readJson(LISTINGS_PATH, []);
          const store = getStore();
          return sendJson(res, 200, {
            ok: true,
            service: "tcb-realty-api",
            uptimeSeconds: Math.round(process.uptime()),
            counts: {
              listings: listings.length,
              bids: store.bids.length,
              inquiries: store.inquiries.length,
              shortlist: store.shortlist.length
            }
          });
        }

        // Listings query, filter, sort & pagination
        if (method === "GET" && pathname === "/api/listings") {
          const listings = readJson(LISTINGS_PATH, []);
          const q = sanitizeText(reqUrl.searchParams.get("q"), 100).toLowerCase();
          const price = sanitizeText(reqUrl.searchParams.get("price"), 20);
          const beds = Number(reqUrl.searchParams.get("beds") || 0);
          const type = sanitizeText(reqUrl.searchParams.get("type"), 40);
          const sort = sanitizeText(reqUrl.searchParams.get("sort"), 30) || "featured";
          const page = Math.max(1, Number(reqUrl.searchParams.get("page") || 1));
          const limit = Math.min(50, Math.max(1, Number(reqUrl.searchParams.get("limit") || 12)));

          let filtered = listings.filter((item) => {
            const textMatch =
              !q ||
              item.title.toLowerCase().includes(q) ||
              item.location.toLowerCase().includes(q) ||
              item.region.toLowerCase().includes(q);
            const priceMatch = matchesPriceRange(item.price, price);
            const bedsMatch = !beds || item.beds >= beds;
            const typeMatch = !type || type === "All" || item.type === type;
            return textMatch && priceMatch && bedsMatch && typeMatch;
          });

          if (sort === "price-asc") filtered.sort((a, b) => a.price - b.price);
          else if (sort === "price-desc") filtered.sort((a, b) => b.price - a.price);
          else if (sort === "beds-desc") filtered.sort((a, b) => b.beds - a.beds);

          const total = filtered.length;
          const totalPages = Math.max(1, Math.ceil(total / limit));
          const safePage = Math.min(page, totalPages);
          const start = (safePage - 1) * limit;
          const items = filtered.slice(start, start + limit);

          return sendJson(res, 200, {
            items,
            total,
            page: safePage,
            limit,
            totalPages
          });
        }

        // Single listing by ID
        if (method === "GET" && pathname.startsWith("/api/listings/")) {
          const id = pathname.replace("/api/listings/", "");
          const listings = readJson(LISTINGS_PATH, []);
          const item = listings.find((l) => l.id === id);
          if (!item) return sendJson(res, 404, { error: "Listing not found." });
          return sendJson(res, 200, { item });
        }

        // Shortlist GET & toggle
        if (method === "GET" && pathname === "/api/shortlist") {
          const store = getStore();
          return sendJson(res, 200, { ids: store.shortlist });
        }

        if (method === "POST" && pathname === "/api/shortlist/toggle") {
          const body = await readRequestBody(req);
          const propertyId = sanitizeText(body.propertyId, 80);
          if (!propertyId) return sendJson(res, 400, { error: "propertyId is required." });

          const store = getStore();
          const idx = store.shortlist.indexOf(propertyId);
          let saved = false;
          if (idx >= 0) {
            store.shortlist.splice(idx, 1);
          } else {
            store.shortlist.push(propertyId);
            saved = true;
          }
          saveStore(store);
          return sendJson(res, 200, { saved, ids: store.shortlist });
        }

        // Bids CRUD
        if (method === "GET" && pathname === "/api/bids") {
          const store = getStore();
          return sendJson(res, 200, { bids: store.bids });
        }

        if (method === "POST" && pathname === "/api/bids") {
          const body = await readRequestBody(req);
          const propertyId = sanitizeText(body.propertyId, 80);
          const title = sanitizeText(body.title, 120);
          const location = sanitizeText(body.location, 120);
          const amount = Number(body.amount);
          if (!propertyId || !title || !Number.isFinite(amount) || amount <= 0) {
            return sendJson(res, 400, { error: "Valid propertyId, title, and amount are required." });
          }

          const store = getStore();
          const existing = store.bids.find((b) => b.propertyId === propertyId);
          if (existing) {
            existing.amount = amount;
            existing.date = "Updated Just Now";
            saveStore(store);
            return sendJson(res, 200, { bid: existing, bids: store.bids });
          }

          const bid = {
            id: "bid-" + Date.now(),
            propertyId,
            title,
            location: location || "Australia",
            amount,
            status: "Submitted",
            date: "Just Now"
          };
          store.bids.unshift(bid);
          saveStore(store);
          return sendJson(res, 201, { bid, bids: store.bids });
        }

        if (method === "PATCH" && pathname.startsWith("/api/bids/")) {
          const bidId = pathname.replace("/api/bids/", "");
          const body = await readRequestBody(req);
          const status = sanitizeText(body.status, 40);
          if (!["Under Review", "Submitted", "Accepted", "Countered"].includes(status)) {
            return sendJson(res, 400, { error: "Invalid bid status." });
          }
          const store = getStore();
          const bid = store.bids.find((b) => b.id === bidId || b.propertyId === bidId);
          if (!bid) return sendJson(res, 404, { error: "Bid not found." });
          bid.status = status;
          saveStore(store);
          return sendJson(res, 200, { bid, bids: store.bids });
        }

        if (method === "DELETE" && pathname.startsWith("/api/bids/")) {
          const bidId = pathname.replace("/api/bids/", "");
          const store = getStore();
          const next = store.bids.filter((b) => b.id !== bidId && b.propertyId !== bidId);
          if (next.length === store.bids.length) {
            return sendJson(res, 404, { error: "Bid not found." });
          }
          store.bids = next;
          saveStore(store);
          return sendJson(res, 200, { deleted: true, bids: store.bids });
        }

        // Inquiries GET & POST
        if (method === "GET" && pathname === "/api/inquiries") {
          const store = getStore();
          return sendJson(res, 200, { inquiries: store.inquiries });
        }

        if (method === "POST" && pathname === "/api/inquiries") {
          const body = await readRequestBody(req);
          const type = sanitizeText(body.type, 40);
          const firstName = sanitizeText(body.firstName, 60);
          const lastName = sanitizeText(body.lastName, 60);
          const email = sanitizeText(body.email, 120);
          const phone = sanitizeText(body.phone, 30);
          const office = sanitizeText(body.office, 60) || "Sydney";
          const methodPref = sanitizeText(body.method, 60) || "Email & Phone";
          const message = sanitizeText(body.message, 500);

          const digits = phone.replace(/\D/g, "");
          if (
            !type ||
            firstName.length < 2 ||
            lastName.length < 2 ||
            !EMAIL_REGEX.test(email) ||
            digits.length < 8 ||
            digits.length > 15 ||
            message.length < 15
          ) {
            return sendJson(res, 400, {
              error: "Please complete all required fields with valid contact details and a message of at least 15 characters."
            });
          }

          const store = getStore();
          const inquiry = {
            id: "TCB-" + String(Math.floor(1000 + Math.random() * 9000)),
            type,
            name: `${firstName} ${lastName}`,
            email,
            phone,
            office,
            method: methodPref,
            message,
            createdAt: new Date().toISOString()
          };
          store.inquiries.unshift(inquiry);
          saveStore(store);
          return sendJson(res, 201, { inquiry });
        }

        // Newsletter POST
        if (method === "POST" && pathname === "/api/newsletter") {
          const body = await readRequestBody(req);
          const email = sanitizeText(body.email, 120).toLowerCase();
          if (!EMAIL_REGEX.test(email)) {
            return sendJson(res, 400, { error: "Please provide a valid email address." });
          }
          const store = getStore();
          if (!store.newsletter.includes(email)) {
            store.newsletter.unshift(email);
            saveStore(store);
          }
          return sendJson(res, 201, { subscribed: true, email });
        }

        // Instant Property Appraisal / Valuation API
        if (method === "POST" && pathname === "/api/valuation") {
          const body = await readRequestBody(req);
          const region = sanitizeText(body.region, 60) || "Sydney";
          const beds = Math.min(10, Math.max(1, Number(body.beds || 3)));
          const baths = Math.min(10, Math.max(1, Number(body.baths || 2)));
          const areaSqm = Math.min(10000, Math.max(50, Number(body.areaSqm || 350)));
          const style = sanitizeText(body.type, 40) || "Villa";

          const basePerSqm = {
            Sydney: 4200,
            Melbourne: 3600,
            Brisbane: 2900,
            "Gold Coast": 3100,
            Perth: 2700,
            "Southern Highlands": 2400
          }[region] || 3000;

          const styleMult = {
            Waterfront: 1.28,
            Architectural: 1.16,
            Estate: 1.12,
            Villa: 1.05
          }[style] || 1.0;

          const midpoint = Math.round(
            (areaSqm * basePerSqm + beds * 145000 + baths * 75000) * styleMult
          );
          const lowEstimate = Math.round(midpoint * 0.93);
          const highEstimate = Math.round(midpoint * 1.07);

          return sendJson(res, 200, {
            region,
            style,
            beds,
            baths,
            areaSqm,
            lowEstimate,
            midpoint,
            highEstimate
          });
        }

        // Auth Endpoints
        if (method === "POST" && pathname === "/api/auth/register") {
          const body = await readRequestBody(req);
          const name = sanitizeText(body.name, 80);
          const email = sanitizeText(body.email, 120).toLowerCase();
          const password = String(body.password || "");
          const role = sanitizeText(body.role, 40) || "Private Buyer";

          if (
            name.length < 3 ||
            !EMAIL_REGEX.test(email) ||
            password.length < 8 ||
            !/[A-Z]/.test(password) ||
            !/\d/.test(password)
          ) {
            return sendJson(res, 400, {
              error: "Name (3+ chars), valid email, and strong password (8+ chars, uppercase & number) are required."
            });
          }

          const store = getStore();
          if (store.users.some((u) => u.email === email)) {
            return sendJson(res, 409, { error: "An account with this email already exists." });
          }

          const user = {
            id: "usr-" + Date.now(),
            name,
            email,
            role,
            passwordHash: hashPassword(password),
            createdAt: new Date().toISOString()
          };
          store.users.push(user);
          saveStore(store);

          const token = signToken({ id: user.id, email: user.email, name: user.name, role: user.role });
          return sendJson(res, 201, {
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
          });
        }

        if (method === "POST" && pathname === "/api/auth/login") {
          const body = await readRequestBody(req);
          const email = sanitizeText(body.email, 120).toLowerCase();
          const password = String(body.password || "");
          const role = sanitizeText(body.role, 40) || "Private Buyer";

          if (!EMAIL_REGEX.test(email) || password.length < 6) {
            return sendJson(res, 400, { error: "Valid email and password (6+ chars) are required." });
          }

          const store = getStore();
          const found = store.users.find((u) => u.email === email);
          if (found) {
            if (!verifyPassword(password, found.passwordHash)) {
              return sendJson(res, 401, { error: "Incorrect password for this account." });
            }
            const token = signToken({
              id: found.id,
              email: found.email,
              name: found.name,
              role: found.role
            });
            return sendJson(res, 200, {
              token,
              user: { id: found.id, name: found.name, email: found.email, role: found.role }
            });
          }

          // Demo-friendly sign-in for unregistered portfolio visitors
          const guestName = email.split("@")[0];
          const token = signToken({ id: "demo", email, name: guestName, role });
          return sendJson(res, 200, {
            token,
            user: { id: "demo", name: guestName, email, role }
          });
        }

        if (method === "POST" && pathname === "/api/auth/forgot-password") {
          const body = await readRequestBody(req);
          const email = sanitizeText(body.email, 120).toLowerCase();
          if (!EMAIL_REGEX.test(email)) {
            return sendJson(res, 400, { error: "Please enter a valid email address." });
          }
          return sendJson(res, 200, {
            sent: true,
            message: `Reset instructions prepared for ${email}.`
          });
        }

        if (method === "GET" && pathname === "/api/auth/me") {
          const authHeader = req.headers.authorization || "";
          const token = authHeader.replace(/^Bearer\s+/i, "");
          const decoded = verifyToken(token);
          if (!decoded) return sendJson(res, 401, { error: "Invalid or expired token." });
          return sendJson(res, 200, { user: decoded });
        }

        return sendJson(res, 404, { error: "API route not found." });
      } catch (err) {
        return sendJson(res, 400, { error: err.message || "Bad request." });
      }
    }

    /* ----------------------------------------------------------------------
       2. STATIC FILE SERVING FROM /public (WITH PATH TRAVERSAL PROTECTION)
       ---------------------------------------------------------------------- */
    const legacyPages = [
      "/about.html",
      "/concierge.html",
      "/contact.html",
      "/dashboard.html",
      "/inter.html",
      "/login.html",
      "/people.html",
      "/practice.html",
      "/service.html",
      "/tcb.html",
      "/trial.html"
    ];
    if (legacyPages.includes(pathname)) {
      res.writeHead(302, { Location: `/pages${pathname}${reqUrl.search}` });
      return res.end();
    }

    const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const resolved = path.resolve(PUBLIC_DIR, relPath);
    if (!resolved.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }

    fs.stat(resolved, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("404 Not Found");
      }
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff"
      });
      fs.createReadStream(resolved).pipe(res);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const PORT = Number(process.env.PORT || 3000);
  const HOST = process.env.HOST || "127.0.0.1";
  const server = createServer();
  server.listen(PORT, HOST, () => {
    console.log(`TCB Realty server running at http://${HOST}:${PORT}`);
  });
}
