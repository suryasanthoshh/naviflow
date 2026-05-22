# Wanderly

A rule-based travel companion for the Middle East and India. Build trips with a smart day-by-day builder, swipe through a personalized For-You feed of destinations, generate context-aware packing lists, and deep-link straight into Google Maps, Waze, or Apple Maps.

No API keys, no external calls — the whole app runs from a local SQLite database and a curated experience library.

## Stack

- **Frontend:** React 18 + Vite + TypeScript, Tailwind CSS, Framer Motion, Zustand, React Router v6, React Hook Form + Zod
- **Backend:** Node.js + Express + TypeScript, SQLite via the built-in `node:sqlite` (no native build step)
- **Assistant engine:** deterministic, in-process rule-based scoring (see `server/src/services/assistantService.ts`)

## Requirements

- **Node.js ≥ 22.5.0** (for the built-in `node:sqlite` module). Verify with `node --version`.

## Getting started

```bash
# 1. Install everything (root, client, server)
npm run install:all

# 2. Run both client and server — no env vars needed
npm run dev
```

Then open:
- Frontend → http://localhost:5173
- Backend  → http://localhost:3001

Optional `server/.env`:

| Var             | Default                  | Purpose                                |
| --------------- | ------------------------ | -------------------------------------- |
| `PORT`          | `3001`                   | API port                               |
| `CLIENT_ORIGIN` | `http://localhost:5173`  | CORS origin for the Vite dev server    |

## Scripts

| Command                | What it does                                              |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Runs frontend (Vite) and backend (tsx watch) together     |
| `npm run install:all`  | Installs root, client, and server deps                    |
| `npm run build`        | Type-checks and builds both client and server             |
| `npm run seed`         | Re-seeds SQLite with destinations and checklist templates |
| `npm run lint`         | ESLint on the client                                      |

## Project structure

```
wanderly/
├── client/    React + Vite frontend
├── server/    Express + SQLite backend
└── package.json    Root scripts (concurrently)
```

## How the assistant works

Everything the planner does is local, deterministic, and instant:

- **For-You feed.** `getFeed()` scores every destination against the user's stored vibes, budget tier, home region, upcoming-season match, and learned signals from `memory_events` (saves bump destinations and their vibes; swipe-lefts deprioritize). Source: `server/src/services/assistantService.ts`.
- **Trip Builder.** Pick a destination, days, vibes, and budget; the right panel fills in a day-by-day plan from a curated experience library in `server/src/data/experiences.json`. **Regenerate** reshuffles deterministically via a seed. Per-slot **Edit** opens a picker of alternatives for that time of day.
- **Smart tips.** Rule-based reminders for Ramadan, Gulf summer heat, India monsoon, Himalayan winter, modest-dress regions, etc. — see `server/src/data/tips.json`.
- **Packing list.** Climate + culture + vibe + duration heuristics, generated from `generatePackingList()`.
- **Trip recap.** Template-driven story generator that computes top vibes from the picked experiences.

All of it returns synchronously in under 100ms.

## API reference

All endpoints are unauthenticated and scoped to the single local user. JSON only.

### Destinations
| Method | Path                          | Notes                              |
| ------ | ----------------------------- | ---------------------------------- |
| GET    | `/api/destinations`           | Full destination catalog           |
| GET    | `/api/destinations/:id`       | One destination                    |

### Assistant
| Method | Path                              | Notes                                              |
| ------ | --------------------------------- | -------------------------------------------------- |
| GET    | `/api/assistant/feed`             | Scored, personalized feed (memory-aware)           |
| POST   | `/api/assistant/itinerary`        | `{ destinationId, days, vibes, budgetTier, shuffleSeed? }` |
| GET    | `/api/assistant/tips`             | Context-aware tips for a destination/date/budget   |
| GET    | `/api/assistant/related/:id`      | "You might also love" suggestions                  |
| POST   | `/api/assistant/packing`          | Packing list from destination + season + vibes     |
| POST   | `/api/assistant/recap`            | Template-based trip recap                          |

Plus standard CRUD under `/api/trips`, `/api/checklists`, `/api/expenses`, `/api/memory`, `/api/preferences`.

## Data & privacy

All data lives in a local SQLite database at `server/data/wanderly.db`. No third-party analytics, no external API calls, no telemetry. Geolocation is opt-in and only triggered by an explicit user action. Export or wipe your data from Settings.

## Future: adding AI

The deterministic engine is intentionally written so an LLM can slot in as a drop-in replacement without changing the routes or the client. Each function in `assistantService.ts` (`getFeed`, `suggestItinerary`, `getPlanningTips`, `getRelatedDestinations`, `generatePackingList`, `generateRecap`) has a stable signature.

When you're ready to layer in AI:

1. Add an `aiService.ts` next to `assistantService.ts` that exposes the **same function signatures**.
2. Wrap each route handler so it tries `aiService` first and falls back to `assistantService` on error or rate-limit.
3. Gate the whole thing behind an env flag like `USE_AI=true`. With the flag off, the app keeps running exactly as it does today.
4. The frontend never knows the difference — same JSON contracts.

This way, the rule-based engine is permanent infrastructure (it's also your offline / outage path), not a placeholder that gets thrown out.

## Production rules

See [`CLAUDE.md`](./CLAUDE.md) for the design system, animation standards, and the non-negotiable quality bar.
