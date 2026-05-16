# NaviFlow

A road-trip tracker. Plan routes, mark stops as you pass them, generate a packing checklist, and watch live progress. Built end-to-end in JavaScript: React + Vite on the front, Express + JWT on the back, a JSON file as the database.

## Features

### Auth
- Email + password registration and login (JWT, 30-day expiry, stored in `localStorage`)
- Forgot password → reset link flow (reset URL is logged to the server console — no SMTP wired up)
- Protected routes via React Router; redirects to `/login` when unauthenticated
- Role-based access: `user` (default) and `admin`

### Trips
- Create a trip manually (origin, destination, intermediate stops) or by pasting a Google Maps / Waze / Apple Maps link
- Distance + duration + fuel estimates (fuel cost auto-computed from price/L × consumption × distance)
- Auto-generated packing checklist on trip creation (keyword-based template — beach trips get sunscreen, mountain trips get hiking gear, etc.)
- Trip status lifecycle: `planned` → `active` → `completed`
- Group trips by status on the dashboard (Active / Upcoming / Completed)

### Trip detail
- **Overview**: stats cards (fuel, duration, progress) + deep-links to open the route in Google Maps, Waze, or Apple Maps
- **Stops**: timeline view from origin → destination; tap a stop while active to mark it visited (auto-recalculates progress %)
- **Checklist**: interactive checkboxes with progress bar
- **Live tracker**: appears when the trip is active — set your current location and progress %, polls the trip every 10s via React Query

### Admin
- Admins see an **Admin** link in the header
- `/admin` lists every user with their trips and statuses
- Non-admins are redirected away from `/admin`

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | React 18, Vite 6, React Router 6, TanStack Query 5 |
| Styling | Tailwind CSS 3 (HSL CSS variables for theming) + `lucide-react` icons |
| Backend | Node.js + Express 4 |
| Auth | `jsonwebtoken` + `bcryptjs` |
| Storage | A single `server/db.json` file (no migrations, no setup) |
| Dev tooling | `concurrently` (runs API + Vite together), ESLint 9 flat config |

## Project layout

```
navi-flow/
├── server/
│   ├── index.js        # Express API
│   └── db.json         # JSON "database"
├── src/
│   ├── App.jsx         # Router + providers
│   ├── main.jsx
│   ├── index.css       # Tailwind + theme tokens
│   ├── lib/
│   │   ├── api.js          # fetch wrapper for /api/*
│   │   ├── AuthContext.jsx # current-user provider
│   │   └── utils.js        # cn() helper
│   ├── components/
│   │   ├── ui/             # Button / Input / Label primitives
│   │   ├── AuthLayout.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── trip-detail/    # LiveTracker, TripOverview, TripStops, TripChecklist
│   │   └── trips/          # TripCard, NewTripModal
│   └── pages/
│       ├── Login.jsx
│       ├── Register.jsx
│       ├── ForgotPassword.jsx
│       ├── ResetPassword.jsx
│       ├── Trips.jsx
│       ├── TripDetail.jsx
│       ├── Admin.jsx
│       └── NotFound.jsx
├── vite.config.js      # /api proxied to localhost:4000
├── tailwind.config.js
└── package.json
```

## Getting started

```bash
cd navi-flow
npm install
npm run dev
```

This starts both processes via `concurrently`:

- **API**: http://localhost:4000
- **Web**: http://localhost:5173

Vite proxies `/api/*` → `:4000`, so the frontend can call the backend with relative URLs and there are no CORS issues in dev.

Other scripts:

```bash
npm run dev:api    # backend only (node --watch)
npm run dev:web    # frontend only (vite)
npm run build      # production frontend bundle → dist/
npm run preview    # serve the built bundle
npm run lint
```

## Seeded accounts

When the included `server/db.json` is used as-is:

| Role  | Email                    | Password   |
|-------|--------------------------|------------|
| Admin | naviflow@naviflow.com    | `Admin123` |
| User  | client@naviflow.com      | `Admin123` |

Delete or edit `server/db.json` to start fresh.

## API reference

All endpoints under `/api`. JWT in `Authorization: Bearer <token>` for protected routes.

### Auth
| Method | Path | Auth | Body |
|--------|------|------|------|
| POST | `/auth/register` | — | `{ email, password }` |
| POST | `/auth/login` | — | `{ email, password }` |
| GET  | `/auth/me` | ✓ | — |
| POST | `/auth/forgot-password` | — | `{ email }` |
| POST | `/auth/reset-password` | — | `{ token, newPassword }` |

### Trips
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET   | `/trips` | ✓ | Returns only the caller's trips |
| POST  | `/trips` | ✓ | Body is the trip payload |
| GET   | `/trips/:id` | ✓ | Owner-scoped |
| PATCH | `/trips/:id` | ✓ | Partial update |

### Other
| Method | Path | Auth | Notes |
|--------|------|------|-------|
| POST | `/checklist/generate` | ✓ | Body `{ title, destination }` → static checklist |
| GET  | `/admin/users` | ✓ admin | Returns every user with their trips |

## Configuration

Environment variables (optional):

| Var | Default | Purpose |
|-----|---------|---------|
| `PORT` | `4000` | API port |
| `JWT_SECRET` | `dev-secret-change-me` | **Change this for any non-local deploy.** |

## Notes & known limitations

- **OTP and Google OAuth are not implemented.** Registration logs the user in immediately; the original Base44-flavored OTP and Google sign-in flows were intentionally dropped to keep the rewrite self-contained.
- **Password resets are dev-mode.** The server prints the reset link (`http://localhost:5173/reset-password?token=…`) to its console instead of emailing it. Hook an email provider in `POST /api/auth/forgot-password` to make this real.
- **Storage is a JSON file.** Fine for a single-user dev environment, not safe under concurrent writes. Swap `loadDb`/`saveDb` in `server/index.js` for a real database when you outgrow it.
- **Default `JWT_SECRET` is committed.** Override via env before deploying.
- **`server/db.json` is committed for convenience** so the seeded accounts work out of the box. If you treat this as a real database, add it to `.gitignore`.

## License

Add a license here if you intend to publish.
