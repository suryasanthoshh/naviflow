import { Router } from "express";
import { sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { auth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { weatherQuerySchema, currencyQuerySchema } from "../validators/schemas.js";
import { env } from "../lib/env.js";

const router = Router();

// Health check — no auth so load balancers / uptime monitors can hit it
router.get("/health", async (req, res) => {
  const checks = {};
  try {
    await db.run(sql`SELECT 1`);
    checks.db = "ok";
  } catch {
    checks.db = "fail";
  }
  checks.llm = env.GROQ_API_KEY ? "configured" : env.GEMINI_API_KEY ? "configured" : "missing";
  checks.email = env.RESEND_API_KEY ? "configured" : "missing";
  const ok = checks.db === "ok";
  res.status(ok ? 200 : 503).json({ ok, checks });
});

// Weather proxy (Open-Meteo, no key)
router.get("/weather", auth, validate({ query: weatherQuerySchema }), async (req, res) => {
  const { lat, lng } = req.query;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=auto&forecast_days=7`;
    const r = await fetch(url);
    if (!r.ok) return res.status(502).json({ error: "Weather lookup failed" });
    res.json(await r.json());
  } catch {
    res.status(502).json({ error: "Weather lookup failed" });
  }
});

// Currency conversion (Frankfurter, no key)
router.get("/currency", auth, validate({ query: currencyQuerySchema }), async (req, res) => {
  const { from, to, amount } = req.query;
  try {
    const r = await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`);
    if (!r.ok) return res.status(502).json({ error: "Currency lookup failed" });
    const data = await r.json();
    const rate = data.rates?.[to];
    res.json({ from, to, rate, amount, converted: rate ? rate * amount : null });
  } catch {
    res.status(502).json({ error: "Currency lookup failed" });
  }
});

export default router;
