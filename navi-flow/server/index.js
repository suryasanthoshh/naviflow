import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, "db.json");
const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const PORT = process.env.PORT || 4000;

const loadDb = () => {
  if (!fs.existsSync(DB_FILE)) return { users: [], trips: [], resetTokens: {} };
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
};
const saveDb = (db) => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

const auth = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    req.userId = jwt.verify(token, SECRET).sub;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

const adminOnly = (req, res, next) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.userId);
  if (!user || user.role !== "admin") return res.status(403).json({ error: "Admin only" });
  next();
};

const publicUser = (u) => ({ id: u.id, email: u.email, role: u.role || "user", createdAt: u.createdAt });

app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });
  const db = loadDb();
  if (db.users.find((u) => u.email === email)) return res.status(409).json({ error: "Email already registered" });
  const user = {
    id: crypto.randomUUID(),
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "user",
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  saveDb(db);
  const token = jwt.sign({ sub: user.id }, SECRET, { expiresIn: "30d" });
  res.json({ access_token: token, user: publicUser(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const db = loadDb();
  const user = db.users.find((u) => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ sub: user.id }, SECRET, { expiresIn: "30d" });
  res.json({ access_token: token, user: publicUser(user) });
});

app.get("/api/auth/me", auth, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(publicUser(user));
});

app.get("/api/admin/users", auth, adminOnly, (req, res) => {
  const db = loadDb();
  const tripsByUser = db.trips.reduce((acc, t) => {
    (acc[t.userId] ||= []).push(t);
    return acc;
  }, {});
  res.json(
    db.users.map((u) => ({
      ...publicUser(u),
      trips: (tripsByUser[u.id] || []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }))
  );
});

app.post("/api/auth/forgot-password", (req, res) => {
  const { email } = req.body;
  const db = loadDb();
  const user = db.users.find((u) => u.email === email);
  if (user) {
    const token = crypto.randomBytes(24).toString("hex");
    db.resetTokens[token] = { userId: user.id, expiresAt: Date.now() + 3600_000 };
    saveDb(db);
    console.log(`[reset] http://localhost:5173/reset-password?token=${token}`);
  }
  res.json({ ok: true });
});

app.post("/api/auth/reset-password", async (req, res) => {
  const { token, newPassword } = req.body;
  const db = loadDb();
  const entry = db.resetTokens[token];
  if (!entry || entry.expiresAt < Date.now()) return res.status(400).json({ error: "Invalid or expired token" });
  const user = db.users.find((u) => u.id === entry.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  delete db.resetTokens[token];
  saveDb(db);
  res.json({ ok: true });
});

app.get("/api/trips", auth, (req, res) => {
  const db = loadDb();
  const trips = db.trips
    .filter((t) => t.userId === req.userId || (t.collaborators || []).includes(req.userId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(trips);
});

app.post("/api/trips", auth, (req, res) => {
  const db = loadDb();
  const trip = {
    id: crypto.randomUUID(),
    userId: req.userId,
    status: "planned",
    progress_percent: 0,
    stops: [],
    trip_checklist: [],
    itinerary: [],
    budget: { currency: "USD", total: 0, spent: {}, categories: {} },
    journal: [],
    favorites: [],
    collaborators: [],
    chat: [],
    shareToken: null,
    ...req.body,
    createdAt: new Date().toISOString(),
  };
  db.trips.push(trip);
  saveDb(db);
  res.json(trip);
});

const findTrip = (db, id, userId) =>
  db.trips.find(
    (t) => t.id === id && (t.userId === userId || (t.collaborators || []).includes(userId))
  );

app.get("/api/trips/:id", auth, (req, res) => {
  const db = loadDb();
  const trip = findTrip(db, req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  res.json(trip);
});

app.patch("/api/trips/:id", auth, (req, res) => {
  const db = loadDb();
  const trip = findTrip(db, req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  Object.assign(trip, req.body);
  saveDb(db);
  res.json(trip);
});

app.delete("/api/trips/:id", auth, (req, res) => {
  const db = loadDb();
  const idx = db.trips.findIndex((t) => t.id === req.params.id && t.userId === req.userId);
  if (idx === -1) return res.status(404).json({ error: "Trip not found" });
  db.trips.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// ---------- AI helpers (heuristic, no API key) ----------
const STYLE_PROFILES = {
  luxury: { breakfast: "Hotel rooftop breakfast", lunch: "Fine dining lunch", dinner: "Michelin-starred dinner", mid: ["Spa session", "Private tour", "Boutique shopping"], pace: "relaxed" },
  backpacking: { breakfast: "Hostel breakfast", lunch: "Street food", dinner: "Local market dinner", mid: ["Free walking tour", "Hostel meetup", "Hidden alleys walk"], pace: "packed" },
  family: { breakfast: "Family-friendly cafe", lunch: "Casual lunch", dinner: "Themed restaurant", mid: ["Family park", "Interactive museum", "Aquarium or zoo"], pace: "relaxed" },
  adventure: { breakfast: "Quick energy breakfast", lunch: "Trail lunch", dinner: "BBQ or local grill", mid: ["Hiking trail", "Kayaking", "Zip-line / climbing"], pace: "packed" },
  foodie: { breakfast: "Famous breakfast spot", lunch: "Food market crawl", dinner: "Tasting menu", mid: ["Cooking class", "Wine or coffee tasting", "Cheese / chocolate tour"], pace: "balanced" },
  romantic: { breakfast: "Cozy bistro breakfast", lunch: "Garden lunch", dinner: "Sunset dinner", mid: ["Couples spa", "Riverside walk", "Live music venue"], pace: "relaxed" },
  cultural: { breakfast: "Local cafe", lunch: "Traditional lunch", dinner: "Cultural show + dinner", mid: ["Historic museum", "Old town walking tour", "Architecture viewing"], pace: "balanced" },
};

const INTEREST_BLURBS = {
  history: "Historic landmark visit",
  art: "Art gallery / museum",
  nature: "Nature reserve walk",
  beach: "Beach time",
  nightlife: "Evening rooftop bar",
  shopping: "Local shopping district",
  photography: "Photo walk through scenic spots",
  hiking: "Scenic hike",
  food: "Food tour",
  music: "Live music venue",
  wellness: "Wellness session",
};

const buildItinerary = ({ destination, days, style, interests, pace, budget }) => {
  const profile = STYLE_PROFILES[style] || STYLE_PROFILES.cultural;
  const interestList = (interests || []).filter((i) => INTEREST_BLURBS[i]);
  const slotsPerDay = pace === "relaxed" ? 3 : pace === "packed" ? 6 : 4;
  const colors = ["sky", "amber", "emerald", "violet", "rose", "indigo", "teal"];

  const out = [];
  for (let d = 0; d < days; d++) {
    const dayActivities = [];
    const slots = ["09:00", "11:00", "13:00", "15:00", "18:00", "20:00", "22:00"].slice(0, slotsPerDay);
    const themes = [
      profile.breakfast,
      interestList[d % Math.max(1, interestList.length)] ? INTEREST_BLURBS[interestList[d % interestList.length]] : profile.mid[0],
      profile.lunch,
      profile.mid[(d + 1) % profile.mid.length],
      profile.dinner,
      profile.mid[(d + 2) % profile.mid.length],
      "Free time / rest",
    ];
    for (let s = 0; s < slots.length; s++) {
      const type = s === 0 ? "food" : s === 2 ? "food" : s === 4 ? "food" : "activity";
      const baseCost = type === "food" ? (style === "luxury" ? 80 : style === "backpacking" ? 12 : 30) : style === "luxury" ? 120 : style === "backpacking" ? 15 : 45;
      dayActivities.push({
        id: crypto.randomUUID(),
        time: slots[s],
        title: themes[s] || "Explore",
        location: destination,
        type,
        estimatedCost: baseCost,
        notes: "",
        done: false,
      });
    }
    out.push({
      id: crypto.randomUUID(),
      day: d + 1,
      title: d === 0 ? `Arrival in ${destination}` : d === days - 1 ? `Final day in ${destination}` : `${destination} Day ${d + 1}`,
      color: colors[d % colors.length],
      activities: dayActivities,
    });
  }
  return out;
};

app.post("/api/itinerary/generate", auth, (req, res) => {
  const { destination = "your destination", days = 3, style = "cultural", interests = [], pace = "balanced", budget = 1000 } = req.body || {};
  const itinerary = buildItinerary({ destination, days: Math.max(1, Math.min(30, days)), style, interests, pace, budget });
  res.json({ itinerary });
});

app.post("/api/checklist/generate", auth, (req, res) => {
  const { title = "", destination = "" } = req.body;
  const base = [
    "Driver's license and registration",
    "Insurance documents",
    "Phone charger and car adapter",
    "Water and snacks",
    "First aid kit",
    "Sunglasses",
    "Cash and cards",
    "Offline maps downloaded",
    "Emergency contacts saved",
  ];
  if (/beach|coast/i.test(`${title} ${destination}`)) base.push("Sunscreen", "Towel", "Swimwear");
  if (/mountain|hike|trail/i.test(`${title} ${destination}`)) base.push("Hiking shoes", "Warm layer");
  res.json({ items: base.map((item) => ({ item, checked: false })) });
});

app.post("/api/pack/generate", auth, (req, res) => {
  const { destination = "", days = 3, activities = [], climate = "mild" } = req.body || {};
  const cat = (name, items) => ({ category: name, items: items.map((item) => ({ item, checked: false })) });
  const base = [
    cat("Documents", ["Passport / ID", "Travel insurance", "Booking confirmations", "Visa (if needed)", "Emergency contacts"]),
    cat("Tech", ["Phone + charger", "Power adapter", "Headphones", "Power bank", "Camera"]),
    cat("Clothing", [
      `${Math.max(3, Math.ceil(days * 0.8))} tops`,
      `${Math.max(2, Math.ceil(days * 0.5))} bottoms`,
      "Underwear / socks",
      "Sleepwear",
      "Comfortable shoes",
    ]),
    cat("Toiletries", ["Toothbrush + paste", "Shampoo", "Deodorant", "Skincare", "Medications"]),
    cat("Essentials", ["Wallet / cards", "Reusable bottle", "Sunglasses", "Day bag"]),
  ];
  if (/cold|snow|winter/i.test(climate)) base.push(cat("Cold weather", ["Heavy jacket", "Gloves", "Thermal layer", "Beanie", "Scarf"]));
  if (/hot|tropical|beach/i.test(climate) || activities.includes("beach"))
    base.push(cat("Beach / Hot", ["Swimwear", "Sunscreen", "Sun hat", "Beach towel", "Sandals"]));
  if (activities.includes("hiking")) base.push(cat("Hiking", ["Hiking boots", "Daypack", "Rain shell", "Trail snacks"]));
  if (activities.includes("nightlife")) base.push(cat("Night out", ["Dressy outfit", "Nice shoes"]));
  res.json({ categories: base });
});

// AI Travel Assistant — rule-based contextual chatbot
const matchIntent = (msg) => {
  const m = msg.toLowerCase();
  if (/visa|passport/.test(m)) return "visa";
  if (/etiquette|custom|tipping|polite/.test(m)) return "etiquette";
  if (/pack|bring|suitcase/.test(m)) return "packing";
  if (/safe|danger|scam/.test(m)) return "safety";
  if (/hidden gem|underrated|off.?beat|secret/.test(m)) return "hidden";
  if (/weather|rain|climate|temperature/.test(m)) return "weather";
  if (/food|eat|restaurant|cuisine/.test(m)) return "food";
  if (/transport|getting around|metro|taxi/.test(m)) return "transport";
  if (/currency|money|cash|exchange/.test(m)) return "currency";
  if (/budget|cost|cheap|expensive/.test(m)) return "budget";
  if (/itinerary|plan|day/.test(m)) return "itinerary";
  if (/language|speak/.test(m)) return "language";
  if (/hi|hello|hey/.test(m)) return "greeting";
  return "general";
};

const respond = (intent, trip) => {
  const dest = trip?.destination || "your destination";
  const map = {
    greeting: `Hi! I'm your AI travel assistant for ${dest}. Ask me about visas, food, hidden gems, packing, safety, etiquette, or your itinerary.`,
    visa: `For most short stays in ${dest}, check the official embassy site 6–8 weeks ahead. Many destinations offer eVisas or visa-on-arrival; carry a passport valid for 6+ months.`,
    etiquette: `In ${dest}: greet warmly, learn 2–3 local phrases ("hello", "thank you"), tip according to local norms (10–15% is broadly safe), and respect religious sites by dressing modestly.`,
    packing: `Pack light. Versatile layers, comfy walking shoes, a daypack, universal adapter, and copies of your docs. Open the Packing tab for a full AI-generated list.`,
    safety: `${dest} is generally fine if you stay alert. Avoid flashing valuables, use registered taxis or ride-share, keep a digital copy of your passport, and save the local emergency number.`,
    hidden: `Hidden gems in ${dest}: try the local-only markets at sunrise, neighborhood cafes a few streets off the main square, sunset viewpoints, and small museums most tourists skip.`,
    weather: `Check the Weather widget in your trip — it pulls the live forecast. Pack a light rain layer year-round; a packable umbrella weighs almost nothing.`,
    food: `For ${dest}, hunt for spots filled with locals, try the regional specialty at least once, and don't skip street food where it's clearly busy and freshly cooked.`,
    transport: `In ${dest}, public transport day passes are usually the best value. Pre-book intercity trains, and use ride-share apps when buses get sparse at night.`,
    currency: `Use the Budget tab's currency converter. Withdraw local cash from bank ATMs (better rates than airport kiosks), and notify your card issuer before traveling.`,
    budget: `A realistic daily budget for ${dest}: backpacker $40–70, mid-range $100–180, luxury $300+. Your Budget tab tracks each category live.`,
    itinerary: `Open the Itinerary tab — you can drag activities, mark them done, and regenerate by style and pace. I can also auto-detect schedule conflicts.`,
    language: `Learn "hello", "thank you", "please", "how much", and "where is" in the local language — even a few words unlock warmer service everywhere.`,
    general: `Great question about ${dest}. I'd suggest cross-checking with a recent local blog, but generally: plan major bookings first, leave 30% of your time unscheduled, and let one neighborhood surprise you.`,
  };
  return map[intent];
};

app.post("/api/chat", auth, (req, res) => {
  const { message = "", tripId } = req.body || {};
  const db = loadDb();
  const trip = tripId ? findTrip(db, tripId, req.userId) : null;
  const intent = matchIntent(message);
  const reply = respond(intent, trip);
  res.json({ reply, intent });
});

// Weather proxy (Open-Meteo, no key required)
app.get("/api/weather", auth, async (req, res) => {
  const { lat, lng } = req.query;
  if (!lat || !lng) return res.status(400).json({ error: "lat and lng required" });
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=auto&forecast_days=7`;
    const r = await fetch(url);
    const data = await r.json();
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: "Weather lookup failed" });
  }
});

// Currency conversion (frankfurter.dev, no key)
app.get("/api/currency", auth, async (req, res) => {
  const { from = "USD", to = "EUR", amount = 1 } = req.query;
  try {
    const r = await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`);
    const data = await r.json();
    const rate = data.rates?.[to];
    res.json({ from, to, rate, amount: Number(amount), converted: rate ? Number(amount) * rate : null });
  } catch {
    res.status(502).json({ error: "Currency lookup failed" });
  }
});

// Shareable public trip via token
app.post("/api/trips/:id/share", auth, (req, res) => {
  const db = loadDb();
  const trip = findTrip(db, req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  trip.shareToken = trip.shareToken || crypto.randomBytes(8).toString("hex");
  saveDb(db);
  res.json({ shareToken: trip.shareToken, url: `/share/${trip.shareToken}` });
});

app.get("/api/share/:token", (req, res) => {
  const db = loadDb();
  const trip = db.trips.find((t) => t.shareToken === req.params.token);
  if (!trip) return res.status(404).json({ error: "Share link not found" });
  const { userId, collaborators, chat, ...publicTrip } = trip;
  res.json(publicTrip);
});

// Collaboration: invite by email
app.post("/api/trips/:id/invite", auth, (req, res) => {
  const { email } = req.body;
  const db = loadDb();
  const trip = db.trips.find((t) => t.id === req.params.id && t.userId === req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  const invitee = db.users.find((u) => u.email === email);
  if (!invitee) return res.status(404).json({ error: "User not found" });
  trip.collaborators = trip.collaborators || [];
  if (!trip.collaborators.includes(invitee.id)) trip.collaborators.push(invitee.id);
  saveDb(db);
  res.json({ ok: true, collaborator: publicUser(invitee) });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
