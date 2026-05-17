/**
 * One-time migration: server/db.json → Turso.
 *
 * Run after `npm run db:push` has applied the schema:
 *   node server/db/migrate-from-json.js
 *
 * Idempotent: re-running will skip records that already exist (by id).
 * Backs up the source file before reading.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { db, schema } from "./client.js";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_PATH = path.join(__dirname, "..", "db.json");
const BACKUP_PATH = path.join(
  __dirname,
  "..",
  `db.json.backup.${new Date().toISOString().replace(/[:.]/g, "-")}`,
);

if (!fs.existsSync(JSON_PATH)) {
  logger.warn("No server/db.json found — nothing to migrate.");
  process.exit(0);
}

fs.copyFileSync(JSON_PATH, BACKUP_PATH);
logger.info({ backup: BACKUP_PATH }, "Backed up existing JSON");

const raw = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));

let migrated = { users: 0, trips: 0, stops: 0, packing: 0, days: 0, activities: 0, chat: 0 };

// ── Users
for (const u of raw.users || []) {
  const existing = await db.select().from(schema.users).where(eq(schema.users.id, u.id));
  if (existing.length) continue;
  await db.insert(schema.users).values({
    id: u.id,
    email: u.email,
    passwordHash: u.passwordHash,
    role: u.role || "user",
    createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
  });
  migrated.users++;
}

// ── Trips and their children
for (const t of raw.trips || []) {
  const existing = await db.select().from(schema.trips).where(eq(schema.trips.id, t.id));
  if (existing.length) continue;

  await db.insert(schema.trips).values({
    id: t.id,
    userId: t.userId,
    title: t.title || "Untitled trip",
    origin: t.origin || "",
    originLat: t.origin_lat ?? null,
    originLng: t.origin_lng ?? null,
    destination: t.destination || "",
    destinationLat: t.destination_lat ?? null,
    destinationLng: t.destination_lng ?? null,
    status: t.status || "planned",
    progressPercent: t.progress_percent ?? 0,
    startDate: t.start_date ?? null,
    estimatedDistanceKm: t.estimated_distance_km ?? null,
    estimatedDurationMinutes: t.estimated_duration_minutes ?? null,
    fuelPricePerLiter: t.fuel_price_per_liter ?? null,
    vehicleConsumptionPer100km: t.vehicle_consumption_per_100km ?? null,
    estimatedFuelCost: t.estimated_fuel_cost ?? null,
    mapsImportUrl: t.maps_import_url ?? null,
    budgetCurrency: t.budget?.currency || "USD",
    budgetTotal: t.budget?.total ?? 0,
    createdAt: t.createdAt ? new Date(t.createdAt) : new Date(),
    updatedAt: new Date(),
  });
  migrated.trips++;

  // Stops
  for (let i = 0; i < (t.stops || []).length; i++) {
    const s = t.stops[i];
    await db.insert(schema.stops).values({
      id: crypto.randomUUID(),
      tripId: t.id,
      sortOrder: i,
      name: s.name || s.label || `Stop ${i + 1}`,
      address: s.address || null,
      lat: s.lat ?? null,
      lng: s.lng ?? null,
      visited: !!s.visited,
      visitedAt: s.visited_at ? new Date(s.visited_at) : null,
    });
    migrated.stops++;
  }

  // Packing (existing data has shape: [{ category, items: [{ item, checked }] }])
  for (const cat of t.packing || []) {
    for (let i = 0; i < (cat.items || []).length; i++) {
      const item = cat.items[i];
      await db.insert(schema.packingItems).values({
        id: crypto.randomUUID(),
        tripId: t.id,
        category: cat.category || "General",
        item: item.item || item.name || "Item",
        checked: !!item.checked,
        sortOrder: i,
      });
      migrated.packing++;
    }
  }

  // Itinerary (existing shape: [{ day, title, color, activities: [...] }])
  for (let di = 0; di < (t.itinerary || []).length; di++) {
    const d = t.itinerary[di];
    const dayId = crypto.randomUUID();
    await db.insert(schema.itineraryDays).values({
      id: dayId,
      tripId: t.id,
      dayNumber: d.day ?? di + 1,
      title: d.title || null,
      color: d.color || null,
    });
    migrated.days++;

    for (let ai = 0; ai < (d.activities || []).length; ai++) {
      const a = d.activities[ai];
      await db.insert(schema.activities).values({
        id: a.id || crypto.randomUUID(),
        dayId,
        sortOrder: ai,
        time: a.time || null,
        title: a.title || "Activity",
        type: a.type || null,
        location: a.location || null,
        estimatedCost: a.estimatedCost ?? 0,
        done: !!a.done,
      });
      migrated.activities++;
    }
  }

  // Chat history
  for (const m of t.chat || []) {
    if (!m.role || !m.content) continue;
    await db.insert(schema.chatMessages).values({
      id: crypto.randomUUID(),
      tripId: t.id,
      role: m.role,
      content: m.content,
      createdAt: m.at ? new Date(m.at) : new Date(),
    });
    migrated.chat++;
  }
}

logger.info(migrated, "Migration complete");
process.exit(0);
