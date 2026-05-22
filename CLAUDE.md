# Wanderly — Project Rules

> Save this as **`CLAUDE.md`** at the project root (Claude Code auto-loads it). Also save a copy as **`.cursorrules`** if you use Cursor.

---

## 🎯 Project Identity

You are building **Wanderly** — a production-grade travel companion for the Middle East and India. The assistant engine is rule-based and runs in-process (no external LLM, no API keys); the app must work end-to-end with zero environment variables. Every change must uphold "shipped consumer product" quality. Think Airbnb × Linear × Notion polish.

---

## 🧭 Golden Rules (read before every change)

1. **UX > everything.** If a change makes the app even slightly less smooth, reject it.
2. **No placeholders.** No `TODO`, no `Lorem Ipsum`, no "coming soon". Build it or remove it.
3. **Mobile-first.** Test mental model on a 375px viewport before desktop.
4. **Optimistic UI always.** Update state instantly, sync to backend in background, rollback on error with a toast.
5. **Every async = skeleton.** Never show a blank screen or bare spinner.
6. **Every action = feedback.** Toast, animation, haptic-feeling scale, or state change. Silence is a bug.
7. **44px minimum touch targets.** Always.
8. **Keyboard accessible.** Every interactive element reachable via Tab, Enter, Esc.
9. **Type-safe.** No `any`. Use Zod for runtime validation at API boundaries.
10. **Consistent.** Reuse primitives from `components/ui/` — never recreate buttons inline.

---

## 🎨 Design Tokens (use these names, never raw hex)

```ts
// tailwind.config.js — extend.colors
sage:    { 300: '#C2D4A0', 500: '#8FAF6E', 700: '#6B8E4E', 900: '#4A6635' }
cream:   { 50:  '#FDF6E3', 100: '#F4E8C8', 200: '#E8E8C8' }
forest:  { 700: '#3B4A2F', 900: '#2A3622' }
mist:    { 100: '#F8F5EC' }
ink:     { 500: '#5C6B4F', 700: '#3B4A2F' }
danger:  { 500: '#C75B4A' }   // muted terracotta, not harsh red
success: { 500: '#6B8E4E' }   // reuse sage
warning: { 500: '#D4A84B' }   // warm amber
```

**Spacing scale:** stick to Tailwind defaults (`4, 6, 8, 12, 16, 24`). Don't use arbitrary `px` values.

**Radii:** `rounded-xl` (12px) for inputs, `rounded-2xl` (16px) for cards, `rounded-3xl` (24px) for hero panels, `rounded-full` for chips/avatars.

**Shadows:** `shadow-sm` default, `shadow-md` on hover, `shadow-xl` for floating elements. Never use `shadow-2xl` (too heavy).

**Typography scale:**
- Display: `font-serif text-5xl md:text-6xl font-light tracking-tight` (Fraunces)
- H1: `font-serif text-3xl md:text-4xl font-normal`
- H2: `font-serif text-2xl font-normal`
- Body: `font-sans text-base leading-relaxed`
- Small: `font-sans text-sm text-ink-500`
- Mono: `font-mono text-sm tabular-nums` (for prices, codes)

---

## 🎬 Animation Standards

- **Default duration:** 200ms for micro, 300ms for transitions, 500ms for entrances
- **Easing:** `cubic-bezier(0.4, 0, 0.2, 1)` (Tailwind's `ease-in-out`) for most, `cubic-bezier(0.34, 1.56, 0.64, 1)` (spring) for joyful moments (save, complete)
- **Button press:** `active:scale-[0.97]` always
- **Hover lift:** `hover:-translate-y-0.5 hover:shadow-md transition-all duration-200`
- **Page transitions:** Framer Motion `AnimatePresence` with `mode="wait"`, fade + 8px slide
- **Stagger lists:** 40ms delay between children on mount
- **Never animate `width`/`height`** — use `transform` and `opacity` only
- **Respect `prefers-reduced-motion`** — gate decorative animations behind it

---

## 🧩 Component Patterns

### Button (the only button in the app)
```tsx
<Button variant="primary | secondary | ghost | danger" size="sm | md | lg" loading? icon? />
```
- Primary: `bg-sage-700 text-cream-50 hover:bg-sage-900`
- Secondary: `bg-mist-100 text-forest-900 hover:bg-cream-200`
- Ghost: `text-forest-700 hover:bg-mist-100`
- Loading: replace label with spinner, keep width stable

### Card
- `bg-white rounded-2xl p-6 shadow-sm border border-sage-300/20`
- Hover (if clickable): `hover:shadow-md hover:-translate-y-0.5 cursor-pointer`

### Input
- Floating label, sage focus ring (`focus:ring-2 focus:ring-sage-500/40`)
- Inline error in `danger-500`, animates in with `slide-down` 150ms
- Never use browser-default focus outline

### Modal / Sheet
- Desktop: centered modal, `max-w-lg`, scale-in 200ms
- Mobile: bottom sheet, drag-to-dismiss, snap points
- Backdrop: `bg-forest-900/40 backdrop-blur-sm`
- Esc closes, click-outside closes, focus trap inside

### Toast (Sonner)
- Top-right desktop, bottom-center mobile
- Success: sage check icon | Error: terracotta + retry button | Info: cream bg
- 3s auto-dismiss, swipe to dismiss on mobile

---

## 🗂️ File & Code Conventions

- **Components:** PascalCase, one component per file, co-locate types
- **Hooks:** `useXxx.ts`, return objects not tuples (better DX)
- **Stores (Zustand):** `useXxxStore.ts`, persist with `zustand/middleware`
- **API calls:** centralized in `lib/api.ts`, never `fetch` in components
- **Types:** shared types in `client/src/types/` AND `server/src/types/`, keep in sync
- **Imports:** absolute paths via `@/` alias, group: external → internal → types → styles
- **No default exports** except for pages and the root App component

---

## 🤖 Assistant Engine Rules

- All assistant logic lives in `server/src/services/assistantService.ts`. Routes under `/api/assistant/*` are thin wrappers.
- Every function is **synchronous and deterministic** — no network, no streaming, no SSE. Itinerary generation must return in under 100ms.
- Always read the user's memory profile (`buildMemoryProfile()`) before scoring — saves, swipes, and visits are the personalization signal.
- Add new behavior by extending the curated data files (`server/src/data/experiences.json`, `tips.json`) before adding code. Data > rules > code.
- When you write a new rule, write it so an LLM could later replicate the output shape — keep return types stable. The rule-based engine is the permanent fallback when AI lands later (see README "Future: adding AI").
- Never import the assistant service from client code. The contract is the HTTP route.

---

## 🧠 Memory Profile Schema

`buildMemoryProfile()` in `server/src/services/memoryService.ts` returns:

```
{
  homeRegion, budgetTier, vibes,
  topSaved, topVisited, skippedVibes,
  recentlyViewed, totalTripsPlanned
}
```

Use it directly in any new assistant function. The schema is the integration contract — keep it stable.

---

## 🔒 Privacy & Data

- All data lives locally in SQLite — no third-party tracking
- No analytics scripts, no fonts loaded from non-Google sources
- Geolocation only on explicit user action, never on page load
- Provide "Export my data" (JSON download) and "Clear all data" in Settings
- Never log full AI prompts in production (PII risk) — log hashes

---

## 🧪 Quality Bar Before Marking Done

Before claiming a feature complete, verify:
- [ ] Works on 375px, 768px, 1280px viewports
- [ ] Keyboard navigation works end-to-end
- [ ] Loading skeleton matches final layout
- [ ] Empty state is designed and helpful
- [ ] Error state has retry CTA
- [ ] Animations don't jank (test on throttled CPU)
- [ ] No console warnings or errors
- [ ] TypeScript strict mode passes
- [ ] Lighthouse score: Performance ≥ 90, Accessibility ≥ 95

---

## 🚫 Never Do This

- Don't add a UI library beyond what's specified (no MUI, no Chakra, no Ant)
- Don't use emoji as functional icons — use Lucide
- Don't use `alert()`, `confirm()`, or `prompt()` — use custom modals
- Don't hard-code strings that should be configurable
- Don't ship features without empty + loading + error states
- Don't use `<a href>` for in-app navigation — use React Router `<Link>`
- Don't fetch in `useEffect` without cleanup / abort controller
- Don't store secrets in client code — proxy through server
- Don't ask the user to confirm before continuing — just execute

---

## 🪄 The Vibe Check

Before committing any change, ask:
> "Would I screenshot this and post it on Twitter?"

If no, polish more.