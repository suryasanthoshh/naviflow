import { z } from "zod";

/**
 * Every Zod schema here uses `.strict()` so that unknown fields cause a 400.
 * This is what kills the mass-assignment bug — even if a client sends
 * { userId: "other" }, the validator rejects it before any handler runs.
 */

// ── Shared
const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);

// ── Auth
export const registerSchema = z
  .object({
    email: z.string().email().max(254),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(200, "Password too long")
      // At least one letter and one number — light but real
      .regex(/[a-zA-Z]/, "Password must contain a letter")
      .regex(/[0-9]/, "Password must contain a number"),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().email().max(254),
    password: z.string().min(1).max(200),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().email().max(254),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10).max(200),
    newPassword: z
      .string()
      .min(8)
      .max(200)
      .regex(/[a-zA-Z]/)
      .regex(/[0-9]/),
  })
  .strict();

// ── Trips: ONLY trip-level fields. No stops, packing, itinerary, chat in PATCH.
// Those have their own endpoints. This is what eliminates the god-object PATCH.
const tripWritableFields = {
  title: z.string().min(1).max(200),
  origin: z.string().min(1).max(300),
  originLat: lat.optional().nullable(),
  originLng: lng.optional().nullable(),
  destination: z.string().min(1).max(300),
  destinationLat: lat.optional().nullable(),
  destinationLng: lng.optional().nullable(),
  status: z.enum(["planned", "active", "completed"]),
  progressPercent: z.number().int().min(0).max(100),
  startDate: z.string().optional().nullable(),
  estimatedDistanceKm: z.number().min(0).max(50000).optional().nullable(),
  estimatedDurationMinutes: z.number().int().min(0).max(60 * 24 * 365).optional().nullable(),
  fuelPricePerLiter: z.number().min(0).max(100).optional().nullable(),
  vehicleConsumptionPer100km: z.number().min(0).max(100).optional().nullable(),
  estimatedFuelCost: z.number().min(0).max(1_000_000).optional().nullable(),
  mapsImportUrl: z.string().url().max(2000).optional().nullable(),
  budgetCurrency: z.string().length(3).optional(),
  budgetTotal: z.number().min(0).max(1_000_000_000).optional(),
};

export const createTripSchema = z
  .object({
    title: tripWritableFields.title,
    origin: tripWritableFields.origin,
    originLat: tripWritableFields.originLat,
    originLng: tripWritableFields.originLng,
    destination: tripWritableFields.destination,
    destinationLat: tripWritableFields.destinationLat,
    destinationLng: tripWritableFields.destinationLng,
    startDate: tripWritableFields.startDate,
    estimatedDistanceKm: tripWritableFields.estimatedDistanceKm,
    estimatedDurationMinutes: tripWritableFields.estimatedDurationMinutes,
    fuelPricePerLiter: tripWritableFields.fuelPricePerLiter,
    vehicleConsumptionPer100km: tripWritableFields.vehicleConsumptionPer100km,
    estimatedFuelCost: tripWritableFields.estimatedFuelCost,
    mapsImportUrl: tripWritableFields.mapsImportUrl,
  })
  .strict();

export const patchTripSchema = z.object(tripWritableFields).strict().partial();

// ── Stops (replace-all because the list is small)
export const stopInputSchema = z
  .object({
    name: z.string().min(1).max(200),
    address: z.string().max(500).optional().nullable(),
    lat: lat.optional().nullable(),
    lng: lng.optional().nullable(),
    visited: z.boolean().optional(),
  })
  .strict();

export const replaceStopsSchema = z
  .object({
    stops: z.array(stopInputSchema).max(50),
  })
  .strict();

// ── Packing
export const packingItemSchema = z
  .object({
    category: z.string().min(1).max(100),
    item: z.string().min(1).max(200),
    checked: z.boolean().optional(),
  })
  .strict();

export const replacePackingSchema = z
  .object({
    items: z.array(packingItemSchema).max(500),
  })
  .strict();

export const updatePackingItemSchema = z
  .object({
    checked: z.boolean(),
  })
  .strict();

// ── Itinerary generation
export const generateItinerarySchema = z
  .object({
    destination: z.string().min(1).max(200),
    days: z.number().int().min(1).max(14),
    style: z.enum([
      "luxury",
      "backpacking",
      "family",
      "adventure",
      "foodie",
      "romantic",
      "cultural",
    ]),
    pace: z.enum(["relaxed", "balanced", "packed"]),
    budget: z.number().min(0).max(1_000_000).optional(),
    interests: z.array(z.string().min(1).max(50)).max(15).optional(),
  })
  .strict();

// ── Chat
export const chatMessageSchema = z
  .object({
    message: z.string().min(1).max(2000),
  })
  .strict();

// ── Packing generation
export const generatePackingSchema = z
  .object({
    title: z.string().min(1).max(200),
    destination: z.string().min(1).max(200),
  })
  .strict();

// ── Query schemas
export const weatherQuerySchema = z
  .object({
    lat: z.coerce.number().pipe(lat),
    lng: z.coerce.number().pipe(lng),
  })
  .strict();

export const currencyQuerySchema = z
  .object({
    from: z.string().length(3).default("USD"),
    to: z.string().length(3).default("EUR"),
    amount: z.coerce.number().min(0).max(1_000_000_000).default(1),
  })
  .strict();
