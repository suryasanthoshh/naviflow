import { Router } from 'express';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db, USER_ID } from '../db/index.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';

export const checklistsRouter = Router();

type ListRow = {
  id: string;
  trip_id: string | null;
  user_id: string;
  title: string;
  category: string | null;
  created_at: string;
};

type ItemRow = {
  id: string;
  checklist_id: string;
  label: string;
  done: number;
  position: number;
  note: string | null;
};

const createListSchema = z.object({
  title: z.string().min(1),
  category: z.enum(['documents', 'packing', 'predeparture', 'cultural', 'custom']).default('custom'),
  tripId: z.string().nullable().optional(),
  items: z.array(z.string().min(1)).default([]),
});

const updateItemSchema = z.object({
  done: z.boolean().optional(),
  label: z.string().optional(),
  note: z.string().nullable().optional(),
  position: z.number().optional(),
});

const addItemSchema = z.object({ label: z.string().min(1) });

const listWithItems = (listId: string) => {
  const list = db
    .prepare('SELECT * FROM checklists WHERE id = ? AND user_id = ?')
    .get(listId, USER_ID) as ListRow | undefined;
  if (!list) return null;
  const items = db
    .prepare('SELECT * FROM checklist_items WHERE checklist_id = ? ORDER BY position, id')
    .all(listId) as ItemRow[];
  return {
    id: list.id,
    tripId: list.trip_id,
    title: list.title,
    category: list.category,
    items: items.map((i) => ({
      id: i.id,
      label: i.label,
      done: Boolean(i.done),
      note: i.note,
      position: i.position,
    })),
  };
};

checklistsRouter.get('/', (_req, res) => {
  const lists = db
    .prepare('SELECT id FROM checklists WHERE user_id = ? ORDER BY created_at DESC')
    .all(USER_ID) as Array<{ id: string }>;
  res.json(lists.map((l) => listWithItems(l.id)).filter(Boolean));
});

checklistsRouter.get('/trip/:tripId', (req, res) => {
  const lists = db
    .prepare('SELECT id FROM checklists WHERE trip_id = ? AND user_id = ? ORDER BY created_at DESC')
    .all(req.params.tripId, USER_ID) as Array<{ id: string }>;
  res.json(lists.map((l) => listWithItems(l.id)).filter(Boolean));
});

checklistsRouter.post('/', validateBody(createListSchema), (req, res) => {
  const body = req.body as z.infer<typeof createListSchema>;
  const id = randomUUID();
  db.prepare(
    'INSERT INTO checklists (id, trip_id, user_id, title, category) VALUES (?, ?, ?, ?, ?)',
  ).run(id, body.tripId ?? null, USER_ID, body.title, body.category);

  const insertItem = db.prepare(
    'INSERT INTO checklist_items (id, checklist_id, label, position) VALUES (?, ?, ?, ?)',
  );
  body.items.forEach((label, i) => insertItem.run(randomUUID(), id, label, i));

  res.status(201).json(listWithItems(id));
});

checklistsRouter.post('/:id/items', validateBody(addItemSchema), (req, res) => {
  const list = db
    .prepare('SELECT id FROM checklists WHERE id = ? AND user_id = ?')
    .get(req.params.id, USER_ID);
  if (!list) throw new HttpError(404, 'Checklist not found');
  const maxPos = (db
    .prepare('SELECT COALESCE(MAX(position), -1) AS m FROM checklist_items WHERE checklist_id = ?')
    .get(req.params.id) as { m: number }).m;
  const itemId = randomUUID();
  db.prepare(
    'INSERT INTO checklist_items (id, checklist_id, label, position) VALUES (?, ?, ?, ?)',
  ).run(itemId, req.params.id, req.body.label, maxPos + 1);
  res.status(201).json(listWithItems(req.params.id));
});

checklistsRouter.put('/items/:itemId', validateBody(updateItemSchema), (req, res) => {
  const item = db
    .prepare(
      `SELECT i.* FROM checklist_items i
       JOIN checklists c ON c.id = i.checklist_id
       WHERE i.id = ? AND c.user_id = ?`,
    )
    .get(req.params.itemId, USER_ID) as ItemRow | undefined;
  if (!item) throw new HttpError(404, 'Item not found');
  const body = req.body as z.infer<typeof updateItemSchema>;
  db.prepare(
    'UPDATE checklist_items SET label = ?, done = ?, note = ?, position = ? WHERE id = ?',
  ).run(
    body.label ?? item.label,
    body.done === undefined ? item.done : body.done ? 1 : 0,
    body.note !== undefined ? body.note : item.note,
    body.position ?? item.position,
    item.id,
  );
  res.json(listWithItems(item.checklist_id));
});

checklistsRouter.delete('/items/:itemId', (req, res) => {
  const item = db
    .prepare(
      `SELECT i.checklist_id FROM checklist_items i
       JOIN checklists c ON c.id = i.checklist_id
       WHERE i.id = ? AND c.user_id = ?`,
    )
    .get(req.params.itemId, USER_ID) as { checklist_id: string } | undefined;
  if (!item) throw new HttpError(404, 'Item not found');
  db.prepare('DELETE FROM checklist_items WHERE id = ?').run(req.params.itemId);
  res.json(listWithItems(item.checklist_id));
});

checklistsRouter.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM checklists WHERE id = ? AND user_id = ?')
    .run(req.params.id, USER_ID);
  if (info.changes === 0) throw new HttpError(404, 'Checklist not found');
  res.status(204).end();
});
