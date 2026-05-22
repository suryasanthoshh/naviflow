import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { buildMemoryProfile } from '../services/memoryService.js';
import {
  getFeed,
  suggestItinerary,
  getPlanningTips,
  getRelatedDestinations,
  generatePackingList,
  generateRecap,
  getExperiencesForDestination,
} from '../services/assistantService.js';

export const assistantRouter = Router();

const csv = (raw: unknown): string[] =>
  String(raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

assistantRouter.get('/feed', (req, res) => {
  const profile = buildMemoryProfile();
  const result = getFeed(profile, {
    vibes: csv(req.query.vibes),
    region: req.query.region ? String(req.query.region) : undefined,
    budgetTier: req.query.budget ? Number(req.query.budget) : undefined,
    exclude: csv(req.query.exclude),
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });
  res.json(result);
});

const itinerarySchema = z.object({
  destinationId: z.string().min(1),
  days: z.number().int().min(1).max(30),
  vibes: z.array(z.string()).default([]),
  budgetTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(3),
  shuffleSeed: z.number().int().optional(),
});

assistantRouter.post('/itinerary', validateBody(itinerarySchema), (req, res) => {
  const body = req.body as z.infer<typeof itinerarySchema>;
  res.json({
    itinerary: suggestItinerary(body),
    pool: getExperiencesForDestination(body.destinationId),
  });
});

assistantRouter.get('/tips', (req, res) => {
  res.json(
    getPlanningTips({
      destinationId: req.query.destinationId ? String(req.query.destinationId) : undefined,
      startDate: req.query.startDate ? String(req.query.startDate) : null,
      days: req.query.days ? Number(req.query.days) : undefined,
      budgetTier: req.query.budgetTier
        ? (Number(req.query.budgetTier) as 1 | 2 | 3)
        : undefined,
    }),
  );
});

assistantRouter.get('/related/:id', (req, res) => {
  const profile = buildMemoryProfile();
  res.json(getRelatedDestinations(req.params.id, profile));
});

const packingSchema = z.object({
  destinationId: z.string().min(1),
  startDate: z.string().nullable().optional(),
  days: z.number().int().min(1).max(60),
  vibes: z.array(z.string()).default([]),
});

assistantRouter.post('/packing', validateBody(packingSchema), (req, res) => {
  const body = req.body as z.infer<typeof packingSchema>;
  res.json(
    generatePackingList({
      destinationId: body.destinationId,
      startDate: body.startDate ?? null,
      days: body.days,
      vibes: body.vibes,
    }),
  );
});

const recapSchema = z.object({
  itinerary: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      blocks: z.array(
        z.object({
          time: z.enum(['morning', 'afternoon', 'evening']),
          title: z.string(),
          experienceId: z.string().nullable().optional(),
          notes: z.string().optional(),
          category: z.string().optional(),
        }),
      ),
    }),
  ),
  destinationIds: z.array(z.string()).optional(),
  startDate: z.string().nullable().optional(),
  days: z.number().int().optional(),
});

assistantRouter.post('/recap', validateBody(recapSchema), (req, res) => {
  const body = req.body as z.infer<typeof recapSchema>;
  res.json({ recap: generateRecap(body) });
});
