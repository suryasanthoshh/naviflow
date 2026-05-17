# Dependencies to add

Run from `navi-flow/`:

```bash
npm install \
  @libsql/client \
  drizzle-orm \
  zod \
  helmet \
  express-rate-limit \
  cookie-parser \
  pino \
  pino-pretty \
  openai

npm install -D drizzle-kit
```

Notes:
- `openai` is used for both OpenAI and Groq (Groq is OpenAI-compatible). One client, two base URLs.
- We're not adding `@google/generative-ai` yet — Gemini is reached via a thin fetch wrapper in `server/lib/llm.js` to keep deps minimal.
- `pino-pretty` is dev-only in spirit but cheap enough to leave as a regular dep so the start script works the same way locally.

Then add to `package.json` scripts:

```jsonc
{
  "scripts": {
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:migrate-from-json": "node server/db/migrate-from-json.js"
  }
}
```
