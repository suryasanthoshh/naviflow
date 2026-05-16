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
app.use(express.json());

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
    .filter((t) => t.userId === req.userId)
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
    ...req.body,
    createdAt: new Date().toISOString(),
  };
  db.trips.push(trip);
  saveDb(db);
  res.json(trip);
});

app.get("/api/trips/:id", auth, (req, res) => {
  const db = loadDb();
  const trip = db.trips.find((t) => t.id === req.params.id && t.userId === req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  res.json(trip);
});

app.patch("/api/trips/:id", auth, (req, res) => {
  const db = loadDb();
  const trip = db.trips.find((t) => t.id === req.params.id && t.userId === req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  Object.assign(trip, req.body);
  saveDb(db);
  res.json(trip);
});

app.post("/api/checklist/generate", auth, (req, res) => {
  const { title = "", destination = "" } = req.body;
  const base = [
    "Driver's license and registration",
    "Insurance documents",
    "Phone charger and car adapter",
    "Water and snacks",
    "First aid kit",
    "Spare tire and jack",
    "Sunglasses",
    "Cash and cards",
    "Offline maps downloaded",
    "Emergency contacts saved",
  ];
  if (/beach|coast/i.test(`${title} ${destination}`)) base.push("Sunscreen", "Towel");
  if (/mountain|hike|trail/i.test(`${title} ${destination}`)) base.push("Hiking shoes", "Warm layer");
  res.json({ items: base.map((item) => ({ item, checked: false })) });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
