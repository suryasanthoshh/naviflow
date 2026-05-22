import { db, DB_FILE } from './index.js';
console.log('Wanderly DB ready at', DB_FILE);
console.log('Tables:');
const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all();
tables.forEach((t) => {
    const count = db.prepare(`SELECT COUNT(*) AS c FROM ${t.name}`).get();
    console.log(`  ${t.name.padEnd(20)} ${count.c} rows`);
});
//# sourceMappingURL=seed.js.map