import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { destinations, type Destination } from '../routes/destinations.js';
import type { MemoryProfile } from './memoryService.js';
import { db, USER_ID } from '../db/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export type Experience = {
  id: string;
  name: string;
  category: string;
  vibes: string[];
  duration: number;
  timeOfDay: Array<'morning' | 'afternoon' | 'evening'>;
  budgetTier: 1 | 2 | 3;
  indoor: boolean;
  tags: string[];
};

type ExperienceGroup = { destinationId: string; experiences: Experience[] };

const EXPERIENCES_PATH = join(__dirname, '..', 'data', 'experiences.json');
const TIPS_PATH = join(__dirname, '..', 'data', 'tips.json');

const experienceGroups: ExperienceGroup[] = JSON.parse(readFileSync(EXPERIENCES_PATH, 'utf-8'));

export type Tip = {
  id: string;
  message: string;
  severity: 'info' | 'warning' | 'tip';
  trigger: {
    country?: string;
    countries?: string[];
    region?: string;
    destinationId?: string;
    destinationIds?: string[];
    months?: string[];
    budgetTier?: 1 | 2 | 3;
    minDays?: number;
  };
};

const tips: Tip[] = JSON.parse(readFileSync(TIPS_PATH, 'utf-8'));

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const getUpcomingMonths = (count: number, from = new Date()): string[] => {
  const months: string[] = [];
  for (let i = 0; i < count; i++) {
    months.push(MONTH_NAMES[(from.getMonth() + i) % 12]);
  }
  return months;
};

const monthsBetween = (startISO: string, days: number): string[] => {
  const start = new Date(startISO);
  if (Number.isNaN(start.getTime())) return [];
  const out = new Set<string>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out.add(MONTH_NAMES[d.getMonth()]);
  }
  return [...out];
};

const lower = (s: string) => s.toLowerCase();
const overlap = <T,>(a: T[], b: T[]) => a.filter((x) => b.includes(x)).length;

type EventRow = { event_type: string; destination_id: string | null };

const loadEvents = (): EventRow[] =>
  db
    .prepare(
      'SELECT event_type, destination_id FROM memory_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 500',
    )
    .all(USER_ID) as EventRow[];

// ─── Feed scoring ────────────────────────────────────────────────────────────

export type FeedOptions = {
  vibes?: string[];
  region?: string;
  budgetTier?: number;
  exclude?: string[];
  limit?: number;
};

export const getFeed = (profile: MemoryProfile, opts: FeedOptions = {}): Destination[] => {
  const events = loadEvents();
  const requestedVibes = (opts.vibes ?? []).map(lower);
  const profileVibes = (profile.vibes ?? []).map(lower);
  const upcoming = getUpcomingMonths(3);
  const exclude = new Set(opts.exclude ?? []);

  // Affinity learning: each saved/added vibe gets +1 weight.
  const vibeAffinity = new Map<string, number>();
  for (const ev of events) {
    if (!ev.destination_id) continue;
    if (ev.event_type !== 'saved' && ev.event_type !== 'planned') continue;
    const dest = destinations.find((d) => d.id === ev.destination_id);
    if (!dest) continue;
    for (const v of dest.vibes) {
      vibeAffinity.set(lower(v), (vibeAffinity.get(lower(v)) ?? 0) + 1);
    }
  }

  const scored = destinations
    .filter((d) => !exclude.has(d.id))
    .filter((d) => (opts.region ? lower(d.region) === lower(opts.region) : true))
    .filter((d) => (opts.budgetTier ? d.budgetTier === opts.budgetTier : true))
    .map((d) => {
      let score = 0;

      const destVibes = d.vibes.map(lower);

      // Strongest signal: explicit vibe request, then stored profile vibes.
      if (requestedVibes.length > 0) {
        score += overlap(destVibes, requestedVibes) * 10;
      }
      if (profileVibes.length > 0) {
        score += overlap(destVibes, profileVibes) * 6;
      }

      // Budget alignment.
      if (profile.budgetTier) {
        if (d.budgetTier === profile.budgetTier) score += 8;
        else if (Math.abs(d.budgetTier - profile.budgetTier) === 1) score += 3;
      }

      // Region preference.
      if (profile.homeRegion && lower(d.region) === lower(profile.homeRegion)) {
        score += 5;
      }

      // Seasonality.
      if (d.bestMonths.some((m) => upcoming.includes(m))) score += 6;

      // Memory-derived signals.
      for (const ev of events) {
        if (ev.destination_id !== d.id) continue;
        if (ev.event_type === 'swipe_left') score -= 20;
        if (ev.event_type === 'saved') score += 15;
        if (ev.event_type === 'visited') score -= 10;
        if (ev.event_type === 'viewed') score -= 1;
      }

      // Vibe affinity transferred from past saves.
      for (const v of destVibes) {
        score += (vibeAffinity.get(v) ?? 0) * 2;
      }

      // Small jitter so identical scores reorder between calls.
      score += Math.random() * 3;

      return { d, score };
    })
    .sort((a, b) => b.score - a.score);

  const limit = opts.limit ?? scored.length;
  return scored.slice(0, limit).map(({ d }) => d);
};

// ─── Itinerary generation ────────────────────────────────────────────────────

export type ItineraryBlock = {
  time: 'morning' | 'afternoon' | 'evening';
  title: string;
  experienceId?: string | null;
  notes?: string;
  category?: string;
};

export type ItineraryDay = {
  id: string;
  label: string;
  blocks: ItineraryBlock[];
};

const emptyBlock = (time: ItineraryBlock['time']): ItineraryBlock => ({
  time,
  title: `Open ${time} · tap to fill`,
  experienceId: null,
});

const TIME_SLOTS: Array<ItineraryBlock['time']> = ['morning', 'afternoon', 'evening'];

export type SuggestItineraryInput = {
  destinationId: string;
  days: number;
  vibes?: string[];
  budgetTier?: 1 | 2 | 3;
  shuffleSeed?: number;
};

export const suggestItinerary = ({
  destinationId,
  days,
  vibes = [],
  budgetTier = 3,
  shuffleSeed,
}: SuggestItineraryInput): ItineraryDay[] => {
  const group = experienceGroups.find((g) => g.destinationId === destinationId);
  if (!group) return [];

  const wanted = vibes.map(lower);

  const candidates = group.experiences
    .filter((e) => e.budgetTier <= budgetTier)
    .map((e) => {
      const score = wanted.length > 0 ? overlap(e.vibes.map(lower), wanted) : 1;
      return { e, score };
    })
    .filter((row) => row.score > 0 || wanted.length === 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Stable secondary: budget-friendly first within same vibe match.
      return a.e.budgetTier - b.e.budgetTier;
    })
    .map((row) => row.e);

  // Apply a deterministic shuffle when the client asks to "Regenerate".
  if (shuffleSeed !== undefined) {
    const pool = candidates.slice();
    let seed = shuffleSeed >>> 0;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    candidates.splice(0, candidates.length, ...pool);
  }

  const used = new Set<string>();
  const out: ItineraryDay[] = [];

  for (let d = 1; d <= days; d++) {
    const day: ItineraryDay = {
      id: `day-${d}`,
      label: `Day ${d}`,
      blocks: TIME_SLOTS.map(emptyBlock),
    };
    day.blocks = day.blocks.map((slot) => {
      const pick = candidates.find((c) => !used.has(c.id) && c.timeOfDay.includes(slot.time));
      if (!pick) return slot;
      used.add(pick.id);
      return {
        time: slot.time,
        title: pick.name,
        experienceId: pick.id,
        category: pick.category,
      };
    });
    out.push(day);
  }
  return out;
};

export const getExperiencesForDestination = (destinationId: string): Experience[] => {
  const group = experienceGroups.find((g) => g.destinationId === destinationId);
  return group?.experiences ?? [];
};

// ─── Planning tips ───────────────────────────────────────────────────────────

export type TipContext = {
  destinationId?: string;
  startDate?: string | null;
  days?: number;
  budgetTier?: 1 | 2 | 3;
};

export const getPlanningTips = (ctx: TipContext): Tip[] => {
  if (!ctx.destinationId) return [];
  const dest = destinations.find((d) => d.id === ctx.destinationId);
  if (!dest) return [];

  const months = ctx.startDate && ctx.days ? monthsBetween(ctx.startDate, ctx.days) : [];

  return tips.filter((t) => {
    const trg = t.trigger;
    if (trg.destinationId && trg.destinationId !== dest.id) return false;
    if (trg.destinationIds && !trg.destinationIds.includes(dest.id)) return false;
    if (trg.country && trg.country !== dest.country) return false;
    if (trg.countries && !trg.countries.includes(dest.country)) return false;
    if (trg.region && trg.region !== dest.region) return false;
    if (trg.budgetTier && ctx.budgetTier && trg.budgetTier !== ctx.budgetTier) return false;
    if (trg.budgetTier && !ctx.budgetTier) return false;
    if (trg.minDays && (!ctx.days || ctx.days < trg.minDays)) return false;
    if (trg.months) {
      if (months.length === 0) return false;
      if (!trg.months.some((m) => months.includes(m))) return false;
    }
    return true;
  });
};

// ─── Related destinations ────────────────────────────────────────────────────

export const getRelatedDestinations = (
  destinationId: string,
  profile: MemoryProfile,
  limit = 6,
): Destination[] => {
  const seed = destinations.find((d) => d.id === destinationId);
  if (!seed) return [];

  const seedVibes = seed.vibes.map(lower);
  const profileVibes = (profile.vibes ?? []).map(lower);

  return destinations
    .filter((d) => d.id !== destinationId)
    .map((d) => {
      const destVibes = d.vibes.map(lower);
      let score = overlap(destVibes, seedVibes) * 5;
      score += overlap(destVibes, profileVibes) * 2;
      if (d.region === seed.region) score += 3;
      if (Math.abs(d.budgetTier - seed.budgetTier) <= 1) score += 2;
      return { d, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ d }) => d);
};

// ─── Packing list ────────────────────────────────────────────────────────────

export type PackingItem = {
  name: string;
  category: 'essentials' | 'clothing' | 'weather' | 'cultural' | 'gear' | 'extras';
  checked: boolean;
};

const BASE_ITEMS: Array<Omit<PackingItem, 'checked'>> = [
  { name: 'Passport + photocopies', category: 'essentials' },
  { name: 'Phone + charger', category: 'essentials' },
  { name: 'Wallet, cards, local cash', category: 'essentials' },
  { name: 'Toothbrush + toiletries', category: 'essentials' },
  { name: 'Travel adapter', category: 'essentials' },
  { name: 'Day bag', category: 'gear' },
  { name: 'Reusable water bottle', category: 'gear' },
];

const SUMMER_MIDDLE_EAST = new Set(['Jun', 'Jul', 'Aug', 'Sep']);
const MONSOON_INDIA = new Set(['Jun', 'Jul', 'Aug', 'Sep']);
const COOL_HIMALAYAN = new Set(['Nov', 'Dec', 'Jan', 'Feb']);
const MODEST_COUNTRIES = new Set(['Saudi Arabia', 'UAE', 'Qatar', 'Kuwait', 'Bahrain', 'Oman']);

export type PackingInput = {
  destinationId: string;
  startDate: string | null;
  days: number;
  vibes: string[];
};

export const generatePackingList = ({
  destinationId,
  startDate,
  days,
  vibes,
}: PackingInput): PackingItem[] => {
  const dest = destinations.find((d) => d.id === destinationId);
  if (!dest) return [];

  const months = startDate ? monthsBetween(startDate, Math.max(days, 1)) : [];
  const vibesLower = vibes.map(lower);
  const items = new Map<string, PackingItem['category']>();
  for (const base of BASE_ITEMS) items.set(base.name, base.category);

  const add = (name: string, category: PackingItem['category']) => {
    if (!items.has(name)) items.set(name, category);
  };

  if (dest.region === 'Middle East' && months.some((m) => SUMMER_MIDDLE_EAST.has(m))) {
    add('SPF 50+ sunscreen', 'weather');
    add('Sunglasses', 'weather');
    add('Light breathable layers', 'clothing');
    add('Cooling towel', 'weather');
  }
  if (dest.country === 'India' && months.some((m) => MONSOON_INDIA.has(m))) {
    add('Compact umbrella', 'weather');
    add('Quick-dry shoes', 'gear');
    add('Dry bag for electronics', 'gear');
  }
  if (months.some((m) => COOL_HIMALAYAN.has(m)) && dest.country === 'India') {
    add('Insulated jacket', 'clothing');
    add('Thermal base layer', 'clothing');
    add('Beanie + gloves', 'clothing');
  }

  if (MODEST_COUNTRIES.has(dest.country)) {
    add('Modest cover for mosques/malls', 'cultural');
    add('Light scarf', 'cultural');
  }

  if (vibesLower.includes('adventure')) {
    add('Hiking shoes', 'gear');
    add('Daypack', 'gear');
  }
  if (vibesLower.includes('beach') || vibesLower.includes('coastal')) {
    add('Swimwear', 'clothing');
    add('Quick-dry towel', 'gear');
    add('Reef-safe sunscreen', 'weather');
  }
  if (vibesLower.includes('cultural') || vibesLower.includes('heritage')) {
    add('Comfortable walking shoes', 'gear');
    add('Camera or phone gimbal', 'extras');
  }
  if (vibesLower.includes('luxury')) {
    add('One smart-casual outfit', 'clothing');
  }
  if (vibesLower.includes('nightlife')) {
    add('Going-out outfit', 'clothing');
  }

  if (days >= 8) {
    add('Laundry sheets', 'extras');
    add('Extra power bank', 'gear');
  }

  return [...items.entries()].map(([name, category]) => ({ name, category, checked: false }));
};

// ─── Recap / Story ───────────────────────────────────────────────────────────

const RECAP_TEMPLATES = [
  '{days} days through {destNames} — {topVibe} energy from sunrise to sundown, with {placeCount} stops you wouldn’t trade.',
  'Your {destNames} trip stacked {placeCount} memorable places into {days} days, leaning hard into {topVibe} and {secondVibe} along the way.',
  '{destNames} delivered: {placeCount} unforgettable stops, {topVibe} at every turn, and the kind of memories that start the next trip planning before you’re home.',
  '{days} days. {destNames}. {placeCount} places you’ll talk about for months — a {topVibe} run with just enough {secondVibe} to keep it interesting.',
  'A {topVibe} kind of trip — {days} days across {destNames}, {placeCount} stops, and a return ticket you’re already eyeing.',
  '{destNames} in {days} days. Highlight reel: {placeCount} places, {topVibe} headline, {secondVibe} undertone.',
  'You walked, ate, and wandered through {destNames} for {days} days — {placeCount} stops, anchored by {topVibe} moments.',
];

type RecapTripInput = {
  itinerary: ItineraryDay[];
  destinationIds?: string[];
  startDate?: string | null;
  days?: number;
};

export const generateRecap = (trip: RecapTripInput): string => {
  const days = trip.days ?? trip.itinerary.length;
  const destIds = (trip.destinationIds && trip.destinationIds.length > 0
    ? trip.destinationIds
    : [...new Set(trip.itinerary.flatMap((d) => d.blocks.map((b) => b.experienceId).filter(Boolean) as string[]))])
    .map((id) => destinations.find((dest) => dest.id === id)?.name)
    .filter(Boolean);
  const destNames = destIds.length > 0 ? destIds.join(' + ') : 'your route';

  const placeCount = trip.itinerary.reduce(
    (n, day) => n + day.blocks.filter((b) => b.experienceId).length,
    0,
  );

  // Derive vibe ranking from the experiences picked across the itinerary.
  const vibeTally = new Map<string, number>();
  for (const day of trip.itinerary) {
    for (const block of day.blocks) {
      if (!block.experienceId) continue;
      for (const group of experienceGroups) {
        const exp = group.experiences.find((e) => e.id === block.experienceId);
        if (!exp) continue;
        for (const v of exp.vibes) {
          vibeTally.set(v, (vibeTally.get(v) ?? 0) + 1);
        }
      }
    }
  }
  const rankedVibes = [...vibeTally.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
  const topVibe = (rankedVibes[0] ?? 'wandering').toLowerCase();
  const secondVibe = (rankedVibes[1] ?? 'discovery').toLowerCase();

  const template = RECAP_TEMPLATES[Math.floor(Math.random() * RECAP_TEMPLATES.length)];

  return template
    .replace('{days}', String(days))
    .replace('{destNames}', destNames)
    .replace('{placeCount}', String(placeCount))
    .replace('{topVibe}', topVibe)
    .replace('{secondVibe}', secondVibe);
};
