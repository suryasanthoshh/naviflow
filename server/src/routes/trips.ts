import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db, USER_ID } from '../db/index.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';

export const tripsRouter = Router();

const dayBlockSchema = z.object({
  time: z.enum(['morning', 'afternoon', 'evening']),
  title: z.string(),
  notes: z.string().optional(),
  placeId: z.string().optional(),
});

const itineraryDaySchema = z.object({
  id: z.string(),
  date: z.string().optional(),
  label: z.string(),
  blocks: z.array(dayBlockSchema),
});

const createTripSchema = z.object({
  title: z.string().min(1),
  destinationId: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  itinerary: z.array(itineraryDaySchema).default([]),
  status: z.enum(['planning', 'upcoming', 'completed']).default('planning'),
  coverImage: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

const updateTripSchema = createTripSchema.partial().extend({
  budget: z.unknown().optional(),
  rating: z.number().min(0).max(5).nullable().optional(),
});

type Row = {
  id: string;
  user_id: string;
  title: string;
  destination_id: string | null;
  start_date: string | null;
  end_date: string | null;
  itinerary: string | null;
  status: string;
  budget: string | null;
  rating: number | null;
  notes: string | null;
  cover_image: string | null;
  created_at: string;
  updated_at: string;
};

const rowToTrip = (r: Row) => ({
  id: r.id,
  title: r.title,
  destinationId: r.destination_id,
  startDate: r.start_date,
  endDate: r.end_date,
  itinerary: r.itinerary ? JSON.parse(r.itinerary) : [],
  status: r.status,
  budget: r.budget ? JSON.parse(r.budget) : null,
  rating: r.rating,
  notes: r.notes,
  coverImage: r.cover_image,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

tripsRouter.get('/', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM trips WHERE user_id = ? ORDER BY updated_at DESC')
    .all(USER_ID) as Row[];
  res.json(rows.map(rowToTrip));
});

tripsRouter.get('/:id', (req, res) => {
  const row = db
    .prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?')
    .get(req.params.id, USER_ID) as Row | undefined;
  if (!row) throw new HttpError(404, 'Trip not found');
  res.json(rowToTrip(row));
});

tripsRouter.post('/', validateBody(createTripSchema), (req, res) => {
  const id = randomUUID();
  const body = req.body as z.infer<typeof createTripSchema>;
  db.prepare(
    `INSERT INTO trips (id, user_id, title, destination_id, start_date, end_date, itinerary, status, cover_image, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    USER_ID,
    body.title,
    body.destinationId ?? null,
    body.startDate ?? null,
    body.endDate ?? null,
    JSON.stringify(body.itinerary),
    body.status,
    body.coverImage ?? null,
    body.notes ?? null,
  );
  const row = db.prepare('SELECT * FROM trips WHERE id = ?').get(id) as Row;
  res.status(201).json(rowToTrip(row));
});

tripsRouter.put('/:id', validateBody(updateTripSchema), (req, res) => {
  const existing = db
    .prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?')
    .get(req.params.id, USER_ID) as Row | undefined;
  if (!existing) throw new HttpError(404, 'Trip not found');

  const body = req.body as z.infer<typeof updateTripSchema>;
  const patch = {
    title: body.title ?? existing.title,
    destination_id: body.destinationId !== undefined ? body.destinationId : existing.destination_id,
    start_date: body.startDate !== undefined ? body.startDate : existing.start_date,
    end_date: body.endDate !== undefined ? body.endDate : existing.end_date,
    itinerary: body.itinerary !== undefined ? JSON.stringify(body.itinerary) : existing.itinerary,
    status: body.status ?? existing.status,
    cover_image: body.coverImage !== undefined ? body.coverImage : existing.cover_image,
    notes: body.notes !== undefined ? body.notes : existing.notes,
    budget: body.budget !== undefined ? JSON.stringify(body.budget) : existing.budget,
    rating: body.rating !== undefined ? body.rating : existing.rating,
  };

  db.prepare(
    `UPDATE trips SET title=?, destination_id=?, start_date=?, end_date=?, itinerary=?, status=?,
       cover_image=?, notes=?, budget=?, rating=?, updated_at=datetime('now')
     WHERE id=? AND user_id=?`,
  ).run(
    patch.title,
    patch.destination_id,
    patch.start_date,
    patch.end_date,
    patch.itinerary,
    patch.status,
    patch.cover_image,
    patch.notes,
    patch.budget,
    patch.rating,
    req.params.id,
    USER_ID,
  );

  const row = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id) as Row;
  res.json(rowToTrip(row));
});

tripsRouter.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM trips WHERE id = ? AND user_id = ?')
    .run(req.params.id, USER_ID);
  if (info.changes === 0) throw new HttpError(404, 'Trip not found');
  res.status(204).end();
});
