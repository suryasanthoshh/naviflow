import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { auth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { consumeUserQuota } from "../middleware/rateLimits.js";
import { generateItinerary, streamCopilotResponse } from "../lib/llm.js";
import {
  generateItinerarySchema,
  chatMessageSchema,
  generatePackingSchema,
} from "../validators/schemas.js";
import { logger } from "../lib/logger.js";

const router = Router();
router.use(auth);

// Schema the LLM must return (validated post-parse).
// If parsing fails twice, we fall through to the template.
const itineraryOutputSchema = z.object({
  itinerary: z
    .array(
      z.object({
        day: z.number().int().positive(),
        title: z.string(),
        color: z.string(),
        activities: z
          .array(
            z.object({
              id: z.string().optional(),
              time: z.string(),
              title: z.string(),
              type: z.enum(["food", "activity"]).optional(),
              location: z.string().optional(),
              estimatedCost: z.number().nonnegative().optional(),
              done: z.boolean().optional(),
            }),
          )
          .min(1)
          .max(10),
      }),
    )
    .min(1)
    .max(14),
});

// Template fallback when LLM is unreachable or returns garbage
const templateItinerary = (input) => ({
  itinerary: Array.from({ length: input.days }, (_, i) => ({
    day: i + 1,
    title: `Day ${i + 1} in ${input.destination}`,
    color: ["sky", "amber", "emerald", "violet", "rose"][i % 5],
    activities: [
      {
        time: "09:00",
        title: `Morning explore in ${input.destination}`,
        type: "activity",
        location: input.destination,
        estimatedCost: 0,
        done: false,
      },
      {
        time: "13:00",
        title: "Local lunch spot",
        type: "food",
        location: input.destination,
        estimatedCost: 20,
        done: false,
      },
      {
        time: "16:00",
        title: "Afternoon activity",
        type: "activity",
        location: input.destination,
        estimatedCost: 15,
        done: false,
      },
    ],
  })),
});

// ── Itinerary generation ─────────────────────────────────
router.post(
  "/itinerary/generate",
  validate({ body: generateItinerarySchema }),
  async (req, res) => {
    try {
      await consumeUserQuota(req.userId, "itinerary", 10);
    } catch (e) {
      if (e.code === "rate_limit_exceeded") {
        return res.status(429).json({ error: e.message, limit: e.limit });
      }
      throw e;
    }

    const validate = (candidate) => {
      const parsed = itineraryOutputSchema.parse(candidate);
      // Inject IDs the frontend needs
      parsed.itinerary = parsed.itinerary.map((d) => ({
        ...d,
        activities: d.activities.map((a) => ({ ...a, id: a.id || crypto.randomUUID() })),
      }));
      return parsed;
    };

    const result = await generateItinerary(req.body, validate, templateItinerary);
    res.json(result);
  },
);

// ── Packing checklist (template-based, will upgrade later) ──
router.post("/pack/generate", validate({ body: generatePackingSchema }), (req, res) => {
  const { title = "", destination = "" } = req.body;
  const climate = (title + " " + destination).toLowerCase();
  const cat = (category, items) => ({
    category,
    items: items.map((i) => ({ item: i, checked: false })),
  });
  const base = [
    cat("Documents", ["Passport / ID", "Travel insurance", "Booking confirmations"]),
    cat("Tech", ["Phone + charger", "Power adapter", "Headphones", "Power bank"]),
    cat("Clothing", ["Tops (×3)", "Bottoms (×2)", "Underwear / socks", "Comfortable shoes"]),
    cat("Toiletries", [
      "Toothbrush + paste",
      "Deodorant",
      "Sunscreen",
      "Medications",
    ]),
    cat("Daily carry", ["Wallet / cards", "Reusable bottle", "Sunglasses", "Day bag"]),
  ];
  if (/cold|snow|winter/.test(climate))
    base.push(cat("Cold weather", ["Heavy jacket", "Gloves", "Thermal layer", "Beanie"]));
  if (/hot|tropical|beach/.test(climate))
    base.push(cat("Beach / Hot", ["Swimwear", "Sunscreen", "Sun hat", "Sandals"]));
  if (/hik|mountain|trek/.test(climate))
    base.push(cat("Hiking", ["Hiking boots", "Daypack", "Rain shell", "Trail snacks"]));
  res.json({ categories: base });
});

// ── Streaming chat (SSE) ──────────────────────────────────
router.post("/trips/:tripId/chat", validate({ body: chatMessageSchema }), async (req, res) => {
  // Verify ownership
  const trip = await db.query.trips.findFirst({
    where: and(eq(schema.trips.id, req.params.tripId), eq(schema.trips.userId, req.userId)),
  });
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  try {
    await consumeUserQuota(req.userId, "chat", 50);
  } catch (e) {
    if (e.code === "rate_limit_exceeded") {
      return res.status(429).json({ error: e.message, limit: e.limit });
    }
    throw e;
  }

  // Persist user message immediately
  await db.insert(schema.chatMessages).values({
    id: crypto.randomUUID(),
    tripId: trip.id,
    role: "user",
    content: req.body.message,
    createdAt: new Date(),
  });

  // Load recent history for context
  const history = await db.query.chatMessages.findMany({
    where: eq(schema.chatMessages.tripId, trip.id),
    orderBy: asc(schema.chatMessages.createdAt),
  });

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  let assistantContent = "";

  await streamCopilotResponse({
    tripContext: trip,
    history: history.slice(0, -1), // exclude the message we just inserted
    message: req.body.message,
    onToken: (delta) => {
      assistantContent += delta;
      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    },
    onDone: async (full) => {
      await db.insert(schema.chatMessages).values({
        id: crypto.randomUUID(),
        tripId: trip.id,
        role: "assistant",
        content: full,
        createdAt: new Date(),
      });
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    },
    onError: (err) => {
      logger.error({ err: err.message }, "Co-pilot stream error");
      res.write(`data: ${JSON.stringify({ error: "Co-pilot unavailable. Try again." })}\n\n`);
      res.end();
    },
  });
});

// ── Get chat history ──────────────────────────────────────
router.get("/trips/:tripId/chat", async (req, res) => {
  const trip = await db.query.trips.findFirst({
    where: and(eq(schema.trips.id, req.params.tripId), eq(schema.trips.userId, req.userId)),
  });
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  const messages = await db.query.chatMessages.findMany({
    where: eq(schema.chatMessages.tripId, trip.id),
    orderBy: asc(schema.chatMessages.createdAt),
  });
  res.json(messages);
});

export default router;
