import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db, USER_ID } from '../db/index.js';
import { validateBody } from '../middleware/validate.js';
import { buildMemoryProfile } from '../services/memoryService.js';

export const memoryRouter = Router();

const eventSchema = z.object({
  type: z.enum(['swipe_right', 'swipe_left', 'saved', 'visited', 'planned', 'viewed']),
  destinationId: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

memoryRouter.get('/', (_req, res) => {
  res.json(buildMemoryProfile());
});

memoryRouter.post('/event', validateBody(eventSchema), (req, res) => {
  const body = req.body as z.infer<typeof eventSchema>;
  const id = randomUUID();
  db.prepare(
    `INSERT INTO memory_events (id, user_id, event_type, destination_id, metadata)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    id,
    USER_ID,
    body.type,
    body.destinationId ?? null,
    body.metadata ? JSON.stringify(body.metadata) : null,
  );
  res.status(201).json({ id });
});

memoryRouter.delete('/', (_req, res) => {
  db.prepare('DELETE FROM memory_events WHERE user_id = ?').run(USER_ID);
  res.status(204).end();
});
