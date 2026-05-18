import { Router } from "express";
import crypto from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { auth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createTripSchema,
  patchTripSchema,
  replaceStopsSchema,
  replacePackingSchema,
  updatePackingItemSchema,
} from "../validators/schemas.js";

const router = Router();

// All routes require auth
router.use(auth);

// Helper: load a trip the user owns, or 404.
// Centralized authorization — eliminates the per-handler "does this user own this trip?" bug surface.
const findOwnedTrip = async (tripId, userId) => {
  return db.query.trips.findFirst({
    where: and(eq(schema.trips.id, tripId), eq(schema.trips.userId, userId)),
  });
};

// Helper: assemble a full trip response with children
const assembleTrip = async (trip) => {
  const [stops, packing, days, chat] = await Promise.all([
    db.query.stops.findMany({
      where: eq(schema.stops.tripId, trip.id),
      orderBy: asc(schema.stops.sortOrder),
    }),
    db.query.packingItems.findMany({
      where: eq(schema.packingItems.tripId, trip.id),
      orderBy: [asc(schema.packingItems.category), asc(schema.packingItems.sortOrder)],
    }),
    db.query.itineraryDays.findMany({
      where: eq(schema.itineraryDays.tripId, trip.id),
      orderBy: asc(schema.itineraryDays.dayNumber),
    }),
    db.query.chatMessages.findMany({
      where: eq(schema.chatMessages.tripId, trip.id),
      orderBy: asc(schema.chatMessages.createdAt),
    }),
  ]);

  // Activities per day
  const itinerary = await Promise.all(
    days.map(async (d) => {
      const acts = await db.query.activities.findMany({
        where: eq(schema.activities.dayId, d.id),
        orderBy: asc(schema.activities.sortOrder),
      });
      return { ...d, activities: acts };
    }),
  );

  // Group packing by category for the UI shape it expects
  const packingByCategory = {};
  for (const p of packing) {
    if (!packingByCategory[p.category]) packingByCategory[p.category] = [];
    packingByCategory[p.category].push(p);
  }
  const packingGrouped = Object.entries(packingByCategory).map(([category, items]) => ({
    category,
    items,
  }));

  return { ...trip, stops, packing: packingGrouped, itinerary, chat };
};

// ── List ──────────────────────────────────────────────────
router.get("/", async (req, res) => {
  const trips = await db.query.trips.findMany({
    where: eq(schema.trips.userId, req.userId),
    orderBy: desc(schema.trips.createdAt),
  });
  res.json(trips);
});

// ── Create ────────────────────────────────────────────────
router.post("/", validate({ body: createTripSchema }), async (req, res) => {
  const id = crypto.randomUUID();
  const now = new Date();
  await db.insert(schema.trips).values({
    id,
    userId: req.userId,
    ...req.body,
    createdAt: now,
    updatedAt: now,
  });
  const trip = await db.query.trips.findFirst({ where: eq(schema.trips.id, id) });
  res.json(await assembleTrip(trip));
});

// ── Get one ───────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  res.json(await assembleTrip(trip));
});

// ── PATCH — strict, trip-level fields only ────────────────
// This is the route that had the mass-assignment vuln. It now:
// 1. Rejects unknown fields via Zod .strict()
// 2. Can't possibly write userId, id, createdAt, etc. because they're not in the schema
// 3. Is owner-scoped via findOwnedTrip
router.patch("/:id", validate({ body: patchTripSchema }), async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  await db
    .update(schema.trips)
    .set({ ...req.body, updatedAt: new Date() })
    .where(eq(schema.trips.id, req.params.id));

  const fresh = await db.query.trips.findFirst({ where: eq(schema.trips.id, req.params.id) });
  res.json(await assembleTrip(fresh));
});

// ── Delete ────────────────────────────────────────────────
router.delete("/:id", async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });
  await db.delete(schema.trips).where(eq(schema.trips.id, req.params.id));
  res.json({ ok: true });
});

// ── Stops: replace all ────────────────────────────────────
router.put("/:id/stops", validate({ body: replaceStopsSchema }), async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  await db.delete(schema.stops).where(eq(schema.stops.tripId, trip.id));
  if (req.body.stops.length) {
    await db.insert(schema.stops).values(
      req.body.stops.map((s, i) => ({
        id: crypto.randomUUID(),
        tripId: trip.id,
        sortOrder: i,
        name: s.name,
        address: s.address ?? null,
        lat: s.lat ?? null,
        lng: s.lng ?? null,
        visited: s.visited ?? false,
      })),
    );
  }
  res.json({ ok: true });
});

// ── Stop: mark visited ────────────────────────────────────
router.post("/:id/stops/:stopId/visit", async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  await db
    .update(schema.stops)
    .set({ visited: true, visitedAt: new Date() })
    .where(and(eq(schema.stops.id, req.params.stopId), eq(schema.stops.tripId, trip.id)));

  res.json({ ok: true });
});

// ── Packing: replace all ──────────────────────────────────
router.put("/:id/packing", validate({ body: replacePackingSchema }), async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.userId);
  if (!trip) return res.status(404).json({ error: "Trip not found" });

  await db.delete(schema.packingItems).where(eq(schema.packingItems.tripId, trip.id));
  if (req.body.items.length) {
    await db.insert(schema.packingItems).values(
      req.body.items.map((p, i) => ({
        id: crypto.randomUUID(),
        tripId: trip.id,
        category: p.category,
        item: p.item,
        checked: p.checked ?? false,
        sortOrder: i,
      })),
    );
  }
  res.json({ ok: true });
});

// ── Packing: toggle a single item ─────────────────────────
router.patch(
  "/:id/packing/:itemId",
  validate({ body: updatePackingItemSchema }),
  async (req, res) => {
    const trip = await findOwnedTrip(req.params.id, req.userId);
    if (!trip) return res.status(404).json({ error: "Trip not found" });

    await db
      .update(schema.packingItems)
      .set({ checked: req.body.checked })
      .where(
        and(
          eq(schema.packingItems.id, req.params.itemId),
          eq(schema.packingItems.tripId, trip.id),
        ),
      );

    res.json({ ok: true });
  },
);

export default router;
