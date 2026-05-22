import { db, USER_ID } from '../db/index.js';
import { destinations } from '../routes/destinations.js';
const tally = (items) => {
    const m = new Map();
    items.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
    return m;
};
const topN = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
export const buildMemoryProfile = () => {
    const user = db
        .prepare('SELECT home_region, budget_tier, vibes FROM users WHERE id = ?')
        .get(USER_ID);
    const events = db
        .prepare('SELECT event_type, destination_id, metadata, created_at FROM memory_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 500')
        .all(USER_ID);
    const saved = events.filter((e) => e.event_type === 'saved' && e.destination_id).map((e) => e.destination_id);
    const visited = events.filter((e) => e.event_type === 'visited' && e.destination_id).map((e) => e.destination_id);
    const skipped = events.filter((e) => e.event_type === 'swipe_left' && e.destination_id).map((e) => e.destination_id);
    const viewed = events.filter((e) => e.event_type === 'viewed' && e.destination_id).map((e) => e.destination_id);
    const planned = events.filter((e) => e.event_type === 'planned').length;
    const skippedDests = skipped.map((id) => destinations.find((d) => d.id === id)).filter(Boolean);
    const skippedVibesAll = skippedDests.flatMap((d) => d.vibes);
    return {
        homeRegion: user?.home_region ?? null,
        budgetTier: user?.budget_tier ?? null,
        vibes: user?.vibes ? JSON.parse(user.vibes) : [],
        topSaved: topN(tally(saved), 10),
        topVisited: topN(tally(visited), 5),
        skippedVibes: topN(tally(skippedVibesAll), 3),
        recentlyViewed: [...new Set(viewed)].slice(0, 5),
        totalTripsPlanned: planned,
    };
};
export const formatMemoryForPrompt = (profile) => {
    const nameOf = (id) => destinations.find((d) => d.id === id)?.name ?? id;
    const budgetLabel = profile.budgetTier === 1 ? 'Budget' : profile.budgetTier === 2 ? 'Mid-range' : profile.budgetTier === 3 ? 'Luxury' : 'Not set';
    return [
        'USER PROFILE:',
        `- Home region: ${profile.homeRegion ?? 'Not set'}`,
        `- Budget tier: ${budgetLabel}`,
        `- Preferred vibes: ${profile.vibes.length ? profile.vibes.join(', ') : 'Not set'}`,
        `- Past destinations: ${profile.topVisited.length ? profile.topVisited.map(nameOf).join(', ') : 'None yet'}`,
        `- Saved destinations: ${profile.topSaved.length ? profile.topSaved.map(nameOf).join(', ') : 'None yet'}`,
        `- Skipped vibes: ${profile.skippedVibes.length ? profile.skippedVibes.join(', ') : 'None yet'}`,
        `- Trips planned to date: ${profile.totalTripsPlanned}`,
    ].join('\n');
};
//# sourceMappingURL=memoryService.js.map