import OpenAI from "openai";
import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { env } from "./env.js";
import { logger } from "./logger.js";

// Groq is OpenAI-compatible: same SDK, different base URL.
const groq = env.GROQ_API_KEY
  ? new OpenAI({
      apiKey: env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
    })
  : null;

const MODELS = {
  itinerary: "llama-3.3-70b-versatile", // quality matters
  chat: "llama-3.1-8b-instant", // speed matters
};

// ── Cache helpers ──────────────────────────────────────────
const hashKey = (obj) => crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");

const getCached = async (key) => {
  const row = await db.query.aiCache.findFirst({
    where: and(eq(schema.aiCache.key, key), gt(schema.aiCache.expiresAt, new Date())),
  });
  return row?.value ?? null;
};

const setCached = async (key, value, ttlMs) => {
  await db
    .insert(schema.aiCache)
    .values({ key, value, expiresAt: new Date(Date.now() + ttlMs) })
    .onConflictDoUpdate({
      target: schema.aiCache.key,
      set: { value, expiresAt: new Date(Date.now() + ttlMs) },
    });
};

// ── Gemini fallback (thin fetch wrapper, no extra dep) ─────
const geminiGenerate = async ({ system, user, jsonMode = false }) => {
  if (!env.GEMINI_API_KEY) throw new Error("Gemini not configured");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${env.GEMINI_API_KEY}`;
  const body = {
    contents: [{ role: "user", parts: [{ text: user }] }],
    systemInstruction: system ? { parts: [{ text: system }] } : undefined,
    generationConfig: jsonMode ? { responseMimeType: "application/json" } : undefined,
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
};

// ── Itinerary generation (JSON mode, validated, cached, with fallbacks) ──
export const generateItinerary = async (input, validateFn, templateFallback) => {
  const cacheKey = `itinerary:${hashKey(input)}`;
  const cached = await getCached(cacheKey);
  if (cached) {
    logger.debug({ cacheKey }, "Itinerary cache hit");
    return cached;
  }

  const system = `You are a road-trip itinerary generator. Always respond with strict JSON matching this schema:
{
  "itinerary": [
    {
      "day": number,
      "title": string,
      "color": "sky"|"amber"|"emerald"|"violet"|"rose"|"indigo"|"teal",
      "activities": [
        {
          "id": string,
          "time": "HH:MM",
          "title": string,
          "type": "food"|"activity",
          "location": string,
          "estimatedCost": number,
          "done": false
        }
      ]
    }
  ]
}

Rules:
- 3-6 activities per day depending on pace (relaxed=3, balanced=4-5, packed=6).
- estimatedCost in USD, integer.
- Times in 24h "HH:MM".
- Include 1-2 meal activities (type "food") per day.
- Activities must be specific to the destination — no generic "explore the city".
- Do NOT include any text outside the JSON. Do not wrap in markdown.`;

  const user = `Destination: ${input.destination}
Days: ${input.days}
Style: ${input.style}
Pace: ${input.pace}
Budget: ${input.budget ? `$${input.budget}` : "moderate"}
Interests: ${(input.interests || []).join(", ") || "general"}`;

  let parsed = null;

  // Try Groq with one retry on parse failure
  if (groq) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const completion = await groq.chat.completions.create({
          model: MODELS.itinerary,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        });
        const raw = completion.choices[0]?.message?.content || "";
        const candidate = JSON.parse(raw);
        parsed = validateFn(candidate);
        break;
      } catch (e) {
        logger.warn({ err: e.message, attempt }, "Groq itinerary attempt failed");
      }
    }
  }

  // Try Gemini
  if (!parsed && env.GEMINI_API_KEY) {
    try {
      const raw = await geminiGenerate({ system, user, jsonMode: true });
      const candidate = JSON.parse(raw);
      parsed = validateFn(candidate);
    } catch (e) {
      logger.warn({ err: e.message }, "Gemini itinerary fallback failed");
    }
  }

  // Last resort: rule-based template
  if (!parsed) {
    logger.info("Falling back to template itinerary");
    parsed = templateFallback(input);
  }

  await setCached(cacheKey, parsed, 24 * 60 * 60 * 1000); // 24h
  return parsed;
};

// ── Streaming chat (SSE) ──────────────────────────────────
const COPILOT_SYSTEM = `You are NaviFlow Road Trip Co-pilot. You help travelers plan road trips: routes, stops, driving logistics, fuel, gear, road safety, what to pack for a drive, when to leave, where to break.

Scope:
- IN scope: anything directly related to a road trip — route choices, scenic detours, where to sleep, fuel, time-of-day for sections, weather on a route, what to bring in the car, vehicle prep, border crossings.
- OUT of scope: general travel advice unrelated to driving (e.g. flight bookings, hotel rewards), politics, off-topic chat.

If a user asks something out of scope, briefly say "That's outside what I help with — I focus on road trips" and offer a related road-trip question they could ask instead.

Be concise. Use short paragraphs. Don't hallucinate specific business names, prices, or current conditions — say "check the latest" or "verify locally" when you don't know.`;

export const streamCopilotResponse = async ({ tripContext, history, message, onToken, onDone, onError }) => {
  if (!groq) {
    onError(new Error("LLM not configured"));
    return;
  }

  const contextLine = tripContext
    ? `Current trip: ${tripContext.title || "untitled"} — ${tripContext.origin} → ${tripContext.destination}.`
    : "No trip context.";

  const messages = [
    { role: "system", content: `${COPILOT_SYSTEM}\n\n${contextLine}` },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  try {
    const stream = await groq.chat.completions.create({
      model: MODELS.chat,
      messages,
      temperature: 0.6,
      stream: true,
      max_tokens: 600,
    });

    let full = "";
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || "";
      if (delta) {
        full += delta;
        onToken(delta);
      }
    }
    onDone(full);
  } catch (e) {
    logger.error({ err: e.message }, "Copilot stream failed");
    onError(e);
  }
};
