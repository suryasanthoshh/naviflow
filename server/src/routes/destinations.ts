import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../middleware/errorHandler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DESTINATIONS_PATH = join(__dirname, '..', 'data', 'destinations.json');

export type Destination = {
  id: string;
  name: string;
  country: string;
  region: 'Middle East' | 'India' | 'Other';
  coords: { lat: number; lng: number };
  image: string;
  tagline: string;
  vibes: string[];
  budgetTier: 1 | 2 | 3;
  bestMonths: string[];
  currency: string;
  language: string[];
  visaInfo: string;
  highlights: string[];
  avgDailyCost: { budget: number; mid: number; luxury: number };
  tips: string[];
};

const destinations: Destination[] = JSON.parse(readFileSync(DESTINATIONS_PATH, 'utf-8'));

export const destinationsRouter = Router();

destinationsRouter.get('/', (_req, res) => {
  res.json(destinations);
});

destinationsRouter.get('/:id', (req, res) => {
  const d = destinations.find((x) => x.id === req.params.id);
  if (!d) throw new HttpError(404, 'Destination not found');
  res.json(d);
});

export { destinations };
