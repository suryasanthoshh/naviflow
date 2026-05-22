import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db, USER_ID } from '../db/index.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';

export const expensesRouter = Router();

const createSchema = z.object({
  tripId: z.string(),
  category: z.enum(['food', 'transport', 'lodging', 'activities', 'shopping', 'other']),
  amount: z.number().positive(),
  currency: z.string().min(1),
  label: z.string().optional(),
});

type Row = {
  id: string;
  trip_id: string;
  category: string;
  amount: number;
  currency: string;
  label: string | null;
  created_at: string;
};

const rowToExpense = (r: Row) => ({
  id: r.id,
  tripId: r.trip_id,
  category: r.category,
  amount: r.amount,
  currency: r.currency,
  label: r.label,
  createdAt: r.created_at,
});

expensesRouter.get('/trip/:tripId', (req, res) => {
  const rows = db
    .prepare(
      `SELECT e.* FROM expenses e
       JOIN trips t ON t.id = e.trip_id
       WHERE e.trip_id = ? AND t.user_id = ?
       ORDER BY e.created_at DESC`,
    )
    .all(req.params.tripId, USER_ID) as Row[];
  res.json(rows.map(rowToExpense));
});

expensesRouter.post('/', validateBody(createSchema), (req, res) => {
  const body = req.body as z.infer<typeof createSchema>;
  const trip = db
    .prepare('SELECT id FROM trips WHERE id = ? AND user_id = ?')
    .get(body.tripId, USER_ID);
  if (!trip) throw new HttpError(404, 'Trip not found');
  const id = randomUUID();
  db.prepare(
    'INSERT INTO expenses (id, trip_id, category, amount, currency, label) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, body.tripId, body.category, body.amount, body.currency, body.label ?? null);
  const row = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Row;
  res.status(201).json(rowToExpense(row));
});

expensesRouter.delete('/:id', (req, res) => {
  const info = db
    .prepare(
      `DELETE FROM expenses WHERE id = ? AND trip_id IN (SELECT id FROM trips WHERE user_id = ?)`,
    )
    .run(req.params.id, USER_ID);
  if (info.changes === 0) throw new HttpError(404, 'Expense not found');
  res.status(204).end();
});
