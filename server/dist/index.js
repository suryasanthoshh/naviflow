import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { DB_FILE } from './db/index.js';
import { destinationsRouter } from './routes/destinations.js';
import { tripsRouter } from './routes/trips.js';
import { checklistsRouter } from './routes/checklists.js';
import { memoryRouter } from './routes/memory.js';
import { aiRouter } from './routes/ai.js';
import { expensesRouter } from './routes/expenses.js';
import { preferencesRouter } from './routes/preferences.js';
import { errorHandler } from './middleware/errorHandler.js';
const app = express();
const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.get('/api/health', (_req, res) => {
    res.json({ ok: true, db: DB_FILE, ai: Boolean(process.env.ANTHROPIC_API_KEY) });
});
app.use('/api/destinations', destinationsRouter);
app.use('/api/trips', tripsRouter);
app.use('/api/checklists', checklistsRouter);
app.use('/api/memory', memoryRouter);
app.use('/api/ai', aiRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/preferences', preferencesRouter);
app.use(errorHandler);
app.listen(PORT, () => {
    console.log(`\n  Wanderly API ready on http://localhost:${PORT}`);
    console.log(`  DB file:         ${DB_FILE}`);
    console.log(`  CORS allowed for: ${CLIENT_ORIGIN}`);
    console.log(`  AI key present:  ${process.env.ANTHROPIC_API_KEY ? 'yes' : 'no'}\n`);
});
//# sourceMappingURL=index.js.map