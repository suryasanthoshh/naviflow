import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";

// Notes on design choices:
// - Boolean stored as integer (SQLite has no bool).
// - All timestamps as integer ms (timestamp_ms mode) — Date in JS, comparable in SQL.
// - We split the previous "god object" trip into normalized child tables
//   (stops, packing_items, itinerary_days, activities, chat_messages) so that
//   a PATCH on the chat doesn't have to rewrite the whole journal.
// - Caches and rate limits are also in DB so the API is stateless across restarts/instances.

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Refresh tokens are stored hashed; rotation + reuse detection.
export const refreshTokens = sqliteTable(
  "refresh_tokens",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
    replacedBy: text("replaced_by"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    userIdx: index("refresh_tokens_user_idx").on(t.userId),
  }),
);

export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
});

export const trips = sqliteTable(
  "trips",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    origin: text("origin").notNull(),
    originLat: real("origin_lat"),
    originLng: real("origin_lng"),
    destination: text("destination").notNull(),
    destinationLat: real("destination_lat"),
    destinationLng: real("destination_lng"),
    status: text("status", { enum: ["planned", "active", "completed"] })
      .notNull()
      .default("planned"),
    progressPercent: integer("progress_percent").notNull().default(0),
    startDate: text("start_date"),
    estimatedDistanceKm: real("estimated_distance_km"),
    estimatedDurationMinutes: integer("estimated_duration_minutes"),
    fuelPricePerLiter: real("fuel_price_per_liter"),
    vehicleConsumptionPer100km: real("vehicle_consumption_per_100km"),
    estimatedFuelCost: real("estimated_fuel_cost"),
    mapsImportUrl: text("maps_import_url"),
    budgetCurrency: text("budget_currency").default("USD"),
    budgetTotal: real("budget_total").default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    userIdx: index("trips_user_idx").on(t.userId),
  }),
);

export const stops = sqliteTable(
  "stops",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull(),
    name: text("name").notNull(),
    address: text("address"),
    lat: real("lat"),
    lng: real("lng"),
    visited: integer("visited", { mode: "boolean" }).notNull().default(false),
    visitedAt: integer("visited_at", { mode: "timestamp_ms" }),
  },
  (t) => ({
    tripIdx: index("stops_trip_idx").on(t.tripId),
  }),
);

export const packingItems = sqliteTable(
  "packing_items",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    item: text("item").notNull(),
    checked: integer("checked", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => ({
    tripIdx: index("packing_trip_idx").on(t.tripId),
  }),
);

export const itineraryDays = sqliteTable(
  "itinerary_days",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    dayNumber: integer("day_number").notNull(),
    title: text("title"),
    color: text("color"),
  },
  (t) => ({
    tripIdx: index("itinerary_days_trip_idx").on(t.tripId),
  }),
);

export const activities = sqliteTable(
  "activities",
  {
    id: text("id").primaryKey(),
    dayId: text("day_id")
      .notNull()
      .references(() => itineraryDays.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull(),
    time: text("time"),
    title: text("title").notNull(),
    type: text("type"),
    location: text("location"),
    estimatedCost: real("estimated_cost").default(0),
    done: integer("done", { mode: "boolean" }).notNull().default(false),
  },
  (t) => ({
    dayIdx: index("activities_day_idx").on(t.dayId),
  }),
);

export const chatMessages = sqliteTable(
  "chat_messages",
  {
    id: text("id").primaryKey(),
    tripId: text("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    tripIdx: index("chat_trip_idx").on(t.tripId),
  }),
);

// Generic K/V cache for geocoding + routing results. TTL enforced in app.
export const geocache = sqliteTable("geocache", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

// LLM response cache. Same shape as geocache but separate so eviction is independent.
export const aiCache = sqliteTable("ai_cache", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

// Per-user daily counters (LLM calls, etc.)
export const rateLimits = sqliteTable(
  "rate_limits",
  {
    key: text("key").primaryKey(), // e.g. "user:abc:itinerary:2026-05-17"
    count: integer("count").notNull().default(0),
    windowEnd: integer("window_end", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => ({
    windowIdx: index("rate_limits_window_idx").on(t.windowEnd),
  }),
);
