import { defineConfig } from "drizzle-kit";
import "dotenv/config";

// Local dev uses a file: URL (no auth token). Prod uses a libsql:// Turso URL.
// drizzle-kit accepts both via the "turso" dialect, but it refuses an empty
// authToken — so we use the "sqlite" dialect for migration generation and
// apply migrations programmatically in server/db/init.js using @libsql/client
// (which transparently handles file: and libsql:// URLs in production).
const url = process.env.TURSO_DATABASE_URL || "file:./local.db";

export default defineConfig({
  schema: "./server/db/schema.js",
  out: "./server/db/migrations",
  dialect: "sqlite",
  dbCredentials: {
    url: url.replace(/^file:/, ""),
  },
});
