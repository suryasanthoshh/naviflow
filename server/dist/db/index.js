import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', '..', 'data');
if (!existsSync(DATA_DIR))
    mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = join(DATA_DIR, 'wanderly.db');
const SCHEMA_PATH = join(__dirname, 'schema.sql');
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
const schema = readFileSync(SCHEMA_PATH, 'utf-8');
db.exec(schema);
// Ensure the single-user row exists.
const userRow = db.prepare('SELECT id FROM users WHERE id = ?').get('me');
if (!userRow) {
    db.prepare(`INSERT INTO users (id, name, home_region, budget_tier, vibes, dark_mode)
     VALUES (?, ?, ?, ?, ?, ?)`).run('me', 'Traveler', null, null, JSON.stringify([]), 0);
}
export const USER_ID = 'me';
export const DB_FILE = DB_PATH;
//# sourceMappingURL=index.js.map