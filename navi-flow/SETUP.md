# NaviFlow — Day 1 + 2 Migration Setup

This is what I just delivered: the foundation that fixes the critical security and architecture issues, plus real LLM integration. The remaining 5 days are scaffolded with a clear next-step plan at the bottom.

---

## 1. Install dependencies

```bash
cd navi-flow

npm install \
  @libsql/client \
  drizzle-orm \
  zod \
  helmet \
  express-rate-limit \
  cookie-parser \
  pino \
  pino-pretty \
  openai \
  dotenv

npm install -D drizzle-kit vitest
```

Add to `package.json` scripts:

```jsonc
{
  "scripts": {
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:migrate-from-json": "node server/db/migrate-from-json.js",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

## 2. Set up Turso

```bash
# Install Turso CLI (one-time)
curl -sSfL https://get.tur.so/install.sh | bash

turso auth signup
turso db create naviflow
turso db tokens create naviflow
turso db show naviflow --url
```

Or for local-only development, skip Turso entirely and set `TURSO_DATABASE_URL=file:./local.db` — libSQL works as a local SQLite file without a token. **Do this first, prove it works locally, then move to Turso.**

## 3. Create `.env`

Copy `.env.example` → `.env` and fill in:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Run twice — once for JWT_ACCESS_SECRET, once for JWT_REFRESH_SECRET
```

For Groq: sign up at https://console.groq.com, generate API key, paste into `GROQ_API_KEY`. No card required.

For Gemini (fallback): https://aistudio.google.com/apikey, paste into `GEMINI_API_KEY`. No card required.

## 4. Apply schema + migrate data

```bash
npm run db:push                # create tables in Turso
npm run db:migrate-from-json   # move data from server/db.json
```

The migration script backs up `db.json` first and is idempotent — safe to re-run.

## 5. Run the new server

```bash
npm run dev:api
```

If env is misconfigured, the server crashes at boot with a clear message about what's missing. That's intentional.

## 6. Verify the security fixes

```bash
# Start the server, then in another terminal:
npm run test
```

Then manually verify the mass-assignment fix:

```bash
# Register user 1
curl -c c1.txt -X POST http://localhost:4000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"a@test.com","password":"Password123"}'

# Create a trip
curl -b c1.txt -X POST http://localhost:4000/api/trips \
  -H 'Content-Type: application/json' \
  -d '{"title":"Test","origin":"X","destination":"Y"}'

# Try mass-assignment — should return 400
curl -b c1.txt -X PATCH http://localhost:4000/api/trips/{tripId} \
  -H 'Content-Type: application/json' \
  -d '{"userId":"evil"}'
# {"error":"Validation failed","details":{...}}
```

---

## What you got from this session

**Security (Day 1 — done)**
- Mass-assignment vuln killed: every PATCH/POST goes through Zod `.strict()` schemas
- httpOnly cookie auth with rotating refresh tokens and reuse detection
- Rate limiting on `/auth/*` (5/15min) + global limiter
- Helmet, CORS pinned to env, JWT secret enforcement at boot
- Bcrypt cost bumped to 12; constant-time-ish login flow to prevent email enumeration
- Auth tests covering the cross-user authorization gap

**Architecture (Day 1 — done)**
- Turso + Drizzle replacing JSON file
- God-object trip split into `trips`, `stops`, `packing_items`, `itinerary_days`, `activities`, `chat_messages`
- DB-backed caches (`geocache`, `ai_cache`) and rate limit counters (`rate_limits`) — stateless API
- Idempotent migration from existing `db.json`
- Structured logging with Pino and secret redaction
- Centralized error handler + `/api/health` endpoint

**AI (Day 2 — done)**
- Real Groq integration (Llama 3.3 70B for itinerary, Llama 3.1 8B for chat)
- Gemini fallback when Groq fails or hits rate limit
- Template fallback when both LLMs are down — app never breaks
- Strict JSON-mode output validated with Zod, one retry on parse failure
- 24h cache on itinerary generations keyed by input hash
- Per-user daily quotas (10 itineraries, 50 chats) stored in DB
- SSE streaming for the Co-pilot chat
- Co-pilot replaces generic Assistant — scope-clamped to road-trip topics
- Frontend updated with streaming reader

---

## What's still ahead (Days 3–7)

I deliberately stopped here rather than spreading thin. Each remaining day is its own discrete chunk:

### Day 3 — Road-trip differentiators
- `server/lib/overpass.js` — query Overpass for POIs near a route polyline; cache in `geocache`
- `server/lib/stopPacer.js` — given a route and a max-drive-per-day, suggest stops every ~2h
- `server/lib/multiDay.js` — segment long routes into daily drives with overnight options
- Frontend: toggleable POI layers on `TripMap.jsx`; "Suggestions" pane

### Day 4 — Reliability + email + observability
- Resend integration (replaces the console.log in `forgot-password`)
- Sentry on backend (Express middleware) + frontend (React error boundary)
- Caching layer for Nominatim + OSRM
- Loading skeletons, optimistic updates on slow paths

### Day 5 — Mobile + PWA
- PWA manifest, service worker, install prompt
- Leaflet tile caching for route bounds
- Mobile audit at 375px; touch targets ≥44px
- Wake Lock API hint for live tracker
- Service worker with route-tile pre-cache

### Day 6 — Tests + CI/CD
- Vitest unit tests for `llm.js`, route math, stop pacer
- Supertest API tests (full auth flow + every authz gap)
- One Playwright happy path
- GitHub Actions: lint + test on PR, auto-deploy on merge
- Coverage thresholds in CI

### Day 7 — Launch
- Privacy + ToS pages
- robots.txt, sitemap, OG tags
- Plausible Analytics
- Cloudflare in front (proxied DNS, WAF, edge rate limit)
- Manual security pass with the test list

---

## Manual steps you still need to do

1. **Get a Groq API key** — 5 min, no card
2. **Get a Gemini API key** — 5 min, no card
3. **Sign up for Turso** — or stay on file: URL for now
4. **Generate JWT secrets** with the node command above
5. **Run the migration** once your `.env` is set
6. **Delete `server/db.json`** after verifying the migrated data looks right (the migration backs it up first)
7. **Update `App.jsx` and `TripDetail.jsx`** to import `Copilot` instead of `Assistant` — I left the file rename to you because there may be other references in your codebase I didn't see

## Files NOT delivered yet (still need work)

- `server/routes/admin.js` — I left this out intentionally per the cut list, but you'll need to remove the admin link from the header if the route is gone
- Updated `Itinerary.jsx`, `Packing.jsx`, `Collaborators.jsx`, etc. on the frontend — they may need small tweaks to match the new API surface (e.g. `replacePacking` instead of patching the whole trip)
- Tests beyond the authz smoke tests

The frontend components mostly still work because the new `api.trips.update()` signature is the same — but for stops/packing, you should switch them to the new dedicated endpoints when convenient.
