import Anthropic from '@anthropic-ai/sdk';
import { buildMemoryProfile, formatMemoryForPrompt } from './memoryService.js';
const apiKey = process.env.ANTHROPIC_API_KEY;
const client = apiKey ? new Anthropic({ apiKey }) : null;
export const isAiEnabled = () => Boolean(client);
const MODEL = 'claude-sonnet-4-5';
const baseSystem = `You are Wanderly's expert travel co-pilot, specialising in the Middle East and India.

Voice:
- Warm, practical, culturally aware. Never patronising.
- Specific over generic — name actual places, dishes, neighbourhoods.
- Acknowledge constraints (visas, prayer times, monsoon, Ramadan) without lecturing.

When the user is planning a trip:
- Ask one clarifying question only if it materially changes the plan; otherwise propose first, refine after.
- Default to a day-by-day plan with morning / afternoon / evening blocks.
- Include realistic transit time and one buffer slot per day.
- Suggest budget actuals in the destination's local currency.
- Flag religious/cultural notes (e.g. Friday closures, modesty in mosques, alcohol rules) when relevant.

Output rules:
- Lead with the answer, not preamble.
- Use short paragraphs. Bullet points only when listing 3+ items.
- Never invent prices — say "roughly" or "expect around".
- If you don't know, say so and ask.`;
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;
const cacheKey = (messages) => JSON.stringify(messages.map((m) => [m.role, m.content.slice(0, 200)]));
export async function* streamChat(messages) {
    if (!client) {
        yield 'AI features need an Anthropic API key. Add ANTHROPIC_API_KEY to server/.env and restart.';
        return;
    }
    const profile = buildMemoryProfile();
    const systemPrompt = `${baseSystem}\n\n${formatMemoryForPrompt(profile)}`;
    const key = cacheKey(messages);
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) {
        yield cached.value;
        return;
    }
    let fullText = '';
    let attempt = 0;
    while (true) {
        try {
            const stream = await client.messages.stream({
                model: MODEL,
                max_tokens: 1500,
                system: systemPrompt,
                messages,
            });
            for await (const event of stream) {
                if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                    fullText += event.delta.text;
                    yield event.delta.text;
                }
            }
            cache.set(key, { value: fullText, expires: Date.now() + CACHE_TTL_MS });
            return;
        }
        catch (err) {
            attempt += 1;
            if (attempt > 1) {
                const message = err instanceof Error ? err.message : 'Unknown AI error';
                yield `\n\n[Trouble reaching the AI: ${message}]`;
                return;
            }
            await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
    }
}
export async function suggestPlan(prompt) {
    if (!client)
        return 'AI features need an Anthropic API key. Add ANTHROPIC_API_KEY to server/.env.';
    const profile = buildMemoryProfile();
    const systemPrompt = `${baseSystem}\n\n${formatMemoryForPrompt(profile)}`;
    const res = await client.messages.create({
        model: MODEL,
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
    });
    const first = res.content[0];
    return first && first.type === 'text' ? first.text : '';
}
//# sourceMappingURL=claudeService.js.map