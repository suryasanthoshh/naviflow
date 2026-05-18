# NaviFlow — Engineering Context

> Created 2026-05-17 at the start of the 7-day soft-launch sprint.
> Keep this file current. Append to the **Decision log** whenever you make a non-trivial architectural choice.

## Positioning (north star)

NaviFlow is **the AI-native road-trip planner**, not a broad trip super-app.
Wedge: AI-augmented road-trip specifics — POI along route, smart stop pacing, offline tiles, fuel/route math, multi-day segmentation.
Target user: someone planning a multi-day road trip, especially in the Gulf, North Africa, South Asia, Eastern Europe.

**Feature acid test:** does this make road-trip planning meaningfully better? If no → cut or defer.

---

## Current architecture (as of sprint start)

Repo layout — git root is `naviflow/`; the working project is `naviflow/navi-flow/`. README sits at `naviflow/README.md`. **All paths below are relative to `navi-flow/`.**

### Frontend
- React 18 + Vite 6 + React Router 6 + TanStack Query 5
- Tailwind 3 (HSL CSS variables) + `lucide-react` icons
- Leaflet 1.9 + `react-leaflet` 4 for maps; OSM tiles
- `src/App.jsx` routes: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/share/:token` (public), `/` (Trips), `/trip/:id` (TripDetail with tabs), `/admin` (admin only), `*` (NotFound).
- Auth state: `src/lib/AuthContext.jsx` calls `api.auth.me()` on mount using a JWT in `localStorage` (`naviflow_token`).
- Fetch wrapper: `src/lib/api.js` — relative `/api/*` calls, JSON, error normalisation. Vite proxy at `localhost:4000`.
- Trip detail tabs: Overview, Itinerary, Budget, Packing, Assistant, Journal, Share (+ optional Admin link).
- Live tracking: `LiveTracker.jsx` uses `navigator.geolocation.watchPosition`; PATCHes the entire trip every ~15s with new `current_lat/lng/location` and `progress_percent`.
- Map: `TripMap.jsx` calls **Nominatim + OSRM directly from the browser** (no backend proxy, no cache).
- Theme: `src/lib/ThemeContext.jsx` toggles `class="dark"` on `<html>`.

### Backend
- Single file: `server/index.js` (409 lines), Express 4.
- Storage: `server/db.json` (`{ users, trips, resetTokens }`).
- Auth: `jsonwebtoken` HS256 (`SECRET = process.env.JWT_SECRET || "dev-secret-change-me"`), 30-day expiry, `bcryptjs` for password hashes. Tokens delivered as Bearer in `Authorization` header.
- "AI" endpoints (`/api/itinerary/generate`, `/api/checklist/generate`, `/api/pack/generate`, `/api/chat`) are **rule-based regex matchers** returning canned strings. No LLM.
- Map APIs: `/api/weather` (Open-Meteo, free), `/api/currency` (Frankfurter, free). Geocoding/routing are called from the browser, not proxied.
- Share/collab: `POST /api/trips/:id/share` mints a token; `GET /api/share/:token` returns a public trip view. `POST /api/trips/:id/invite` adds a collaborator user by email.
- Admin: `GET /api/admin/users` returns every user and their trips.

### Data shape today (db.json)
- **users[]**: `{ id (uuid), email, passwordHash, role: "user" | "admin", createdAt (ISO) }`
- **trips[]** — single god-object per trip with all sub-collections inline:
  - identity: `id`, `userId`, `title`, `status` ("planned" | "active" | "completed"), `progress_percent`, `createdAt`
  - route: `origin`, `origin_lat`, `origin_lng`, `destination`, `destination_lat`, `destination_lng`, `start_date`, `estimated_distance_km`, `estimated_duration_minutes`, `fuel_price_per_liter`, `vehicle_consumption_per_100km`, `estimated_fuel_cost`
  - live: `current_location`, `current_lat`, `current_lng`
  - sub-collections: `stops[] { name, address, lat, lng, visited, visited_at }`, `trip_checklist[] { item, checked }`, `itinerary[] { id, day, title, color, activities[] { id, time, title, location, type, estimatedCost, notes, done } }`, `packing[] { category, items[] { item, checked } }` (only on some trips), `journal[] { id, title, body, photo (base64 data URL!), createdAt }` (only on some trips), `chat[] { role, content, at (ms) }` (only on some trips), `collaborators[] (userId[])`, `favorites[]` (declared but never written), `climate`, `shareToken`
- **resetTokens**: keyed object `{ tokenString: { userId, expiresAt (ms epoch) } }`

Seeded users:
- `naviflow@naviflow.com` (admin, password `Admin123`)
- `client@naviflow.com` (user, password `Admin123`) — owns all 3 sample trips

---

## Divergence report (prompt vs. reality)

The sprint prompt is largely accurate. Notable additions / corrections:

1. **Repo nesting.** Git root is `naviflow/`; the actual project lives in `naviflow/navi-flow/`. The README is one level up. `CLAUDE.md` is placed inside `navi-flow/` (the project working directory) so Claude Code loads it.
2. **Nominatim + OSRM are called from the browser**, not the backend (`src/lib/geocode.js`). The 1 req/s public policy will ban end-user IPs, not the server's. **Day 3 must route these via the backend** for caching to actually help.
3. **Journal photos are base64 data URLs stored inline in `db.json`**. Every PATCH ships them all back. This compounds the "Trip is a god object" problem. Journal is on the CUT list, so the migration will drop these fields — no Day-1 work, but worth flagging.
4. **`favorites` and `maps_import_url`** are referenced/defaulted but never written. Safe to drop in the migration.
5. **`resetTokens`** is a keyed object, not an array. Migration script must enumerate keys.
6. **Trip detail re-polls every 10s** (`refetchInterval: 10000`) regardless of status. Combined with the god-object trip, this hammers bandwidth. Day 1's narrow PATCH/PUT endpoints + Day 4's logging will surface this.
7. **`POST /api/trips/:id/share` accepts collaborators**, not just owners (uses `findTrip`). Share is cut anyway — endpoint will be removed.
8. **`/api/admin/users` returns every user + every trip** with no pagination — fine for cut-list (admin is dropped).
9. **No CSRF protection.** Once cookies replace `localStorage`, SameSite=Lax + POST-only auth endpoints is adequate for this scale; no separate CSRF token needed unless we add cross-origin POST forms.
10. **Trip stored in db.json with `current_location: "Al Qasimia, Sharjah, UAE"`** despite an SF→LA route — confirms the user actually tests live tracking from the Gulf. Reinforces the geographic positioning.
11. **The `chat` endpoint doesn't persist server-side.** The frontend stores chat history on the trip and PATCHes it back. After Day-1 normalization the schema has a `chat_messages` table that Day 2 starts using; the frontend chat persistence path flips at the same time.
12. **`Object.assign(trip, req.body)` is the only mass-assignment site** I could find (PATCH `/api/trips/:id`, line 170). POST `/api/trips` spreads `...req.body` before setting `userId` and `createdAt`, so server-controlled fields win — but it still persists arbitrary attacker-supplied fields. Both will be replaced by allowlisted Zod schemas on Day 1.
13. **Two seeded users + three sample trips** must survive the migration with their IDs and password hashes intact, or the seeded login credentials stop working.

---

## Locked decisions (do not propose alternatives without explicit approval)

| Layer | Choice |
|---|---|
| Database | Turso (libSQL/SQLite at the edge) — verify free-tier limits at signup |
| ORM | Drizzle (libSQL adapter) |
| Validation | Zod with `.strict()` on every request body |
| LLM primary | Groq — Llama 3.3 70B (itineraries), Llama 3.1 8B (chat) |
| LLM fallback | Google Gemini (free tier) |
| Backend host | Fly.io free tier (persistent VMs) |
| Frontend host | Cloudflare Pages |
| CDN / DDoS | Cloudflare proxied in front of everything |
| Email | Resend (3k/mo free, 100/day) |
| Error tracking | Sentry (5k errors/mo free) — frontend + backend |
| Logging | Pino structured JSON |
| Auth tokens | httpOnly + Secure + SameSite=Lax cookies; 15-min access + 7-day rotating refresh with reuse detection. **No `localStorage`.** |
| Tests | Vitest + Supertest + one Playwright happy-path |
| Analytics | Plausible (free for low traffic, no cookie banner) |

Budget for paid services this week: **$0**. Free tiers only.

---

## CUT list — do not touch this week

- Journal tab (and journal storage)
- Generic "AI Assistant" — replaced by focused Road Trip Co-pilot
- Multi-category budget — keep fuel + lodging only, kill flights/food/shopping/activities/transport rows
- Admin panel + `/api/admin/*`
- Trip share tokens / public sharing (`/share/:token`, `POST /:id/share`, `PublicTrip.jsx`)
- PDF export (browser print is the "export")
- Google OAuth / OTP

If a task would require touching anything in this list, **stop and ask first**.

---

## BUILD list — road-trip wedge

1. **POI along route** — Overpass API for fuel stations, restaurants, viewpoints, rest stops near each route leg. Toggleable map layers. Cache aggressively.
2. **Smart stop pacing** — for routes >2h driving, auto-suggest stops every ~120 min near interesting POIs.
3. **Multi-day segmentation** — split long routes into daily drives with overnight stop suggestions (3–4 nearby town options each).
4. **Offline map tiles** — Leaflet-offline plugin caching route tiles to IndexedDB; PWA manifest; installable; service worker for shell.
5. **Real LLM integration** — Groq primary, Gemini fallback. JSON-mode prompts, Zod-validated, one retry on parse failure. Per-user limits: 10 itinerary gens/day, 50 chat msgs/day. Itinerary cache 24h.
6. **Road Trip Co-pilot** — replaces generic chat. Scope clamped to route, stops, driving, fuel, gear, logistics. SSE streaming. Forbids hallucinating business names/prices/conditions.

---

## Day-by-day plan

- **Day 1 — Database migration + security lockdown.** Turso + Drizzle, JSON→DB seed, Zod everywhere, field allowlists, env validation, cookie auth with rotating refresh, rate-limit `/auth/*`, helmet, CORS pin, **authorization tests written first**.
- **Day 2 — Real AI.** Wire Groq + Gemini fallback for `/api/itinerary/generate` and `/api/chat`. SSE streaming. Itinerary cache table. Per-user daily rate limits. Frontend `Assistant.jsx` → `Copilot.jsx`.
- **Day 3 — Road-trip differentiators.** Overpass POI with cache. Stop pacer. Multi-day segmenter. Toggleable POI layers + "Suggestions" pane on map.
- **Day 4 — Reliability, email, observability.** Resend (real password reset + invite emails). Sentry FE + BE. Pino. `/api/health`. Graceful degradation for every external. React error boundary. No `console.log` remaining.
- **Day 5 — Mobile + PWA.** 375px audit. ≥44px touch targets. Full-screen map. PWA manifest + icons + service worker (shell + Leaflet tiles for active trip). Wake Lock during live tracker. `viewport-fit=cover` + safe-area insets.
- **Day 6 — Tests + CI/CD.** Vitest unit (validators, route math, pacer, segmenter), Supertest integration (auth flow, trips CRUD, **cross-user authz**), Playwright happy path. GH Actions: lint + typecheck + test. Auto-deploy on merge to main. Coverage threshold: 70% on `server/`, 50% on `src/`.
- **Day 7 — Launch prep.** Privacy + ToS (template + hand-reviewed data section). robots.txt, sitemap, OG meta, favicon set. Plausible. Cloudflare proxy + force HTTPS + basic WAF + edge rate limit. Manual security pass. Clean-phone smoke test. Final launch checklist.

---

## Non-negotiables across the week

- Zero `Object.assign(x, req.body)` patterns anywhere by end of Day 1.
- Every request body validated through Zod with `.strict()`.
- Every protected route has an authorization test proving user A cannot access user B's data.
- No new feature beyond the BUILD list. Propose, don't add.
- No `console.log` in production code by Day 4.
- No secrets in the repo. Ever. `.env.example` with placeholders only.
- No breaking change to a working feature without a regression test first.
- PR descriptions explain "why", not just "what changed".

---

## Blocker log

| Date | Blocker | Status |
|---|---|---|
| 2026-05-18 | **Frontend↔Backend field-name mismatch.** New Drizzle schema returns trip fields in camelCase (`destinationLat`, `progressPercent`, `startDate`, etc.); legacy frontend components in `src/components/trip-detail/*` and `src/pages/TripDetail.jsx` still read snake_case (`destination_lat`, `progress_percent`, `start_date`). Login now works, but trip-detail rendering will be partially broken until the frontend is updated or a response transformer is added. Also missing in the new schema: `current_lat`, `current_lng`, `current_location` (used by LiveTracker PATCH) and `trip_checklist` (used by TripChecklist). | Open — needs Day 1.5 follow-up: add missing columns to schema, regenerate migration, and either (a) add a snake_case output transformer in `routes/trips.js` or (b) update the 8 frontend files. |
| 2026-05-18 | Cut-list items still referenced in the frontend: `src/pages/Admin.jsx`, `src/pages/PublicTrip.jsx`, `src/components/trip-detail/Journal.jsx`, `src/components/trip-detail/Assistant.jsx`, plus the `journal`, `assistant`, `share` tabs in `TripDetail.jsx`. Backend routes for admin/share were never built into the new server. | Open — Day 4 cleanup. |

## Working agreement with the user

- One day at a time. Each day ends with green tests, clean commits, a PR description. **Wait for merge before starting the next day.**
- Show a file-level plan before writing code each day.
- **Ask before:** adding any dependency, changing the locked stack, touching the cut list, schema migrations on data the user might care about, working past the day's scope.
- **Decide on own:** refactors within a file already being edited, test additions, error handling, logging, comments, naming.
- Surface conflicts between the prompt and reality immediately; don't quietly improvise.

---

## Decision log

| Date | Decision | Rationale |
|---|---|---|
| 2026-05-18 | Use `dialect: "sqlite"` for drizzle-kit migration *generation* with `file:` URL, apply migrations programmatically via `server/db/init.js` using `@libsql/client`. | drizzle-kit's `turso` dialect refuses an empty authToken (required for local `file:` URLs). The libSQL client transparently handles both `file:` and `libsql://` URLs, so the same init script works for local dev and Turso prod. |
| 2026-05-18 | Mount `metaRoutes` BEFORE `aiRoutes` in `server/index.js`. | Both are mounted under `/api`. `aiRoutes` applies `router.use(auth)`, which would otherwise intercept `/api/health` (a public route on metaRoutes) and return 401. |
| 2026-05-17 | Place `CLAUDE.md` at `navi-flow/CLAUDE.md`, not git root. | Project working directory is `navi-flow/`; Claude Code auto-loads the nearest CLAUDE.md upward. The git root only holds the README. |
| 2026-05-17 | Replace wide `PATCH /api/trips/:id` with narrow per-action endpoints (`PUT /:id/stops`, `PUT /:id/checklist`, `POST /:id/status`, etc.) — proposed for Day 1. | Allowlisting fields on one wide PATCH is fragile and hard to audit. Separate endpoints make the threat model explicit and let Zod schemas stay tight. Each frontend caller already knows which collection it's editing. |
| 2026-05-17 | Cookies with `SameSite=Lax`, no separate CSRF tokens. | Auth endpoints are POST-only, no cross-site forms, soft-launch scale. Re-evaluate if we add public POST forms or third-party embeds. |
| 2026-05-17 | Keep `server/db.json` in the repo through Day 1 as the migration source, then add to `.gitignore` after seeding Turso. | The seeded admin/user accounts need to keep working in the new DB. |
| 2026-05-17 | Migration script must preserve user `id` and `passwordHash` exactly. | Otherwise the seeded login credentials break. |
