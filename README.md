# Wanderly

An AI-powered travel companion for the Middle East and India. Plan trips with a Claude-backed co-pilot, swipe through a personalized For-You feed of destinations, build smart checklists, and deep-link straight into Google Maps, Waze, or Apple Maps.

## Stack

- **Frontend:** React 18 + Vite + TypeScript, Tailwind CSS, Framer Motion, Zustand, React Router v6, React Hook Form + Zod
- **Backend:** Node.js + Express + TypeScript, SQLite via the built-in `node:sqlite` (no native build step)
- **AI:** Anthropic Claude via `@anthropic-ai/sdk`

## Requirements

- **Node.js ≥ 22.5.0** (for the built-in `node:sqlite` module). Verify with `node --version`.

## Getting started

```bash
# 1. Install everything (root, client, server)
npm run install:all

# 2. Add your Anthropic API key
cp server/.env.example server/.env
# edit server/.env and set ANTHROPIC_API_KEY=...

# 3. Run both client and server
npm run dev
```

Then open:
- Frontend → http://localhost:5173
- Backend  → http://localhost:3001

## Scripts

| Command                | What it does                                             |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Runs frontend (Vite) and backend (tsx watch) together    |
| `npm run install:all`  | Installs root, client, and server deps                   |
| `npm run build`        | Type-checks and builds both client and server            |
| `npm run seed`         | Re-seeds SQLite with destinations and checklist templates |
| `npm run lint`         | ESLint on the client                                     |

## Project structure

```
wanderly/
├── client/    React + Vite frontend
├── server/    Express + SQLite backend
└── package.json    Root scripts (concurrently)
```

## AI features

The planner streams Claude responses via Server-Sent Events. Without an `ANTHROPIC_API_KEY`, the app falls back to an empty state with a clear message — it does not crash.

## Data & privacy

All data lives in a local SQLite database at `server/data/wanderly.db`. No third-party analytics. Geolocation is opt-in and only triggered by an explicit user action. Export or wipe your data from Settings.

## Production rules

See [`CLAUDE.md`](./CLAUDE.md) for the design system, animation standards, and the non-negotiable quality bar.
