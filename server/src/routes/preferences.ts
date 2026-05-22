import { Router } from 'express';
import { z } from 'zod';
import { db, USER_ID } from '../db/index.js';
import { validateBody } from '../middleware/validate.js';

export const preferencesRouter = Router();

const updateSchema = z.object({
  homeRegion: z.enum(['Middle East', 'India', 'Other']).nullable().optional(),
  budgetTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable().optional(),
  vibes: z.array(z.string()).optional(),
  darkMode: z.boolean().optional(),
  name: z.string().optional(),
});

type UserRow = {
  id: string;
  name: string | null;
  home_region: string | null;
  budget_tier: number | null;
  vibes: string | null;
  dark_mode: number;
};

const rowToUser = (r: UserRow) => ({
  id: r.id,
  name: r.name,
  homeRegion: r.home_region,
  budgetTier: r.budget_tier,
  vibes: r.vibes ? JSON.parse(r.vibes) : [],
  darkMode: Boolean(r.dark_mode),
});

preferencesRouter.get('/', (_req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(USER_ID) as UserRow;
  res.json(rowToUser(row));
});

preferencesRouter.put('/', validateBody(updateSchema), (req, res) => {
  const body = req.body as z.infer<typeof updateSchema>;
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(USER_ID) as UserRow;
  db.prepare(
    `UPDATE users SET
       name = ?, home_region = ?, budget_tier = ?, vibes = ?, dark_mode = ?,
       updated_at = datetime('now')
     WHERE id = ?`,
  ).run(
    body.name ?? existing.name,
    body.homeRegion !== undefined ? body.homeRegion : existing.home_region,
    body.budgetTier !== undefined ? body.budgetTier : existing.budget_tier,
    body.vibes !== undefined ? JSON.stringify(body.vibes) : existing.vibes,
    body.darkMode !== undefined ? (body.darkMode ? 1 : 0) : existing.dark_mode,
    USER_ID,
  );
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(USER_ID) as UserRow;
  res.json(rowToUser(row));
});

preferencesRouter.post('/export', (_req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(USER_ID);
  const trips = db.prepare('SELECT * FROM trips WHERE user_id = ?').all(USER_ID);
  const checklists = db.prepare('SELECT * FROM checklists WHERE user_id = ?').all(USER_ID);
  const items = db
    .prepare(
      `SELECT i.* FROM checklist_items i
       JOIN checklists c ON c.id = i.checklist_id
       WHERE c.user_id = ?`,
    )
    .all(USER_ID);
  const events = db.prepare('SELECT * FROM memory_events WHERE user_id = ?').all(USER_ID);
  const expenses = db
    .prepare(
      `SELECT e.* FROM expenses e JOIN trips t ON t.id = e.trip_id WHERE t.user_id = ?`,
    )
    .all(USER_ID);
  res.json({
    exportedAt: new Date().toISOString(),
    user,
    trips,
    checklists,
    checklist_items: items,
    memory_events: events,
    expenses,
  });
});

preferencesRouter.post('/wipe', (_req, res) => {
  db.exec(`
    DELETE FROM expenses;
    DELETE FROM checklist_items;
    DELETE FROM checklists;
    DELETE FROM memory_events;
    DELETE FROM trips;
    UPDATE users SET name = NULL, home_region = NULL, budget_tier = NULL,
      vibes = '[]', dark_mode = 0 WHERE id = '${USER_ID}';
  `);
  res.status(204).end();
});
