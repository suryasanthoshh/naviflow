import { Router } from 'express';
import { z } from 'zod';
import { isAiEnabled, streamChat, suggestPlan } from '../services/claudeService.js';
import { validateBody } from '../middleware/validate.js';
export const aiRouter = Router();
const chatSchema = z.object({
    messages: z.array(z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1),
    })).min(1),
});
const suggestSchema = z.object({ prompt: z.string().min(1) });
aiRouter.get('/status', (_req, res) => {
    res.json({ enabled: isAiEnabled() });
});
aiRouter.post('/chat', validateBody(chatSchema), async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    const send = (event, data) => {
        res.write(`event: ${event}\n`);
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    };
    try {
        for await (const chunk of streamChat(req.body.messages)) {
            send('delta', { text: chunk });
        }
        send('done', { ok: true });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        send('error', { message });
    }
    finally {
        res.end();
    }
});
aiRouter.post('/suggest', validateBody(suggestSchema), async (req, res, next) => {
    try {
        const text = await suggestPlan(req.body.prompt);
        res.json({ text });
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=ai.js.map