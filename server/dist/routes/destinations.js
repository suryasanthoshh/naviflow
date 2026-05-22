import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../middleware/errorHandler.js';
const __dirname = dirname(fileURLToPath(import.meta.url));
const DESTINATIONS_PATH = join(__dirname, '..', 'data', 'destinations.json');
const destinations = JSON.parse(readFileSync(DESTINATIONS_PATH, 'utf-8'));
export const destinationsRouter = Router();
destinationsRouter.get('/', (_req, res) => {
    res.json(destinations);
});
destinationsRouter.get('/:id', (req, res) => {
    const d = destinations.find((x) => x.id === req.params.id);
    if (!d)
        throw new HttpError(404, 'Destination not found');
    res.json(d);
});
export { destinations };
//# sourceMappingURL=destinations.js.map