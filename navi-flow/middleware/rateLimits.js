import rateLimit from "express-rate-limit";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "../db/client.js";

// IP-based rate limit for auth — prevents credential stuffing
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many attempts. Try again in 15 minutes." },
});

// More forgiving global limit — protects against scraping
export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

/**
 * Per-user daily quota stored in the DB so it survives restarts and works across instances.
 * Used for expensive operations (LLM calls). Returns a numeric remaining count.
 *
 * If allowance is exceeded, throws with code "rate_limit_exceeded".
 */
export const consumeUserQuota = async (userId, kind, dailyLimit) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const key = `user:${userId}:${kind}:${today.toISOString().slice(0, 10)}`;
  const windowEnd = new Date(today);
  windowEnd.setUTCDate(windowEnd.getUTCDate() + 1);

  const existing = await db.query.rateLimits.findFirst({
    where: eq(schema.rateLimits.key, key),
  });

  if (existing && existing.windowEnd.getTime() > Date.now()) {
    if (existing.count >= dailyLimit) {
      const err = new Error(`Daily limit reached for ${kind}`);
      err.code = "rate_limit_exceeded";
      err.limit = dailyLimit;
      throw err;
    }
    await db
      .update(schema.rateLimits)
      .set({ count: existing.count + 1 })
      .where(eq(schema.rateLimits.key, key));
    return dailyLimit - (existing.count + 1);
  }

  await db
    .insert(schema.rateLimits)
    .values({ key, count: 1, windowEnd })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: { count: 1, windowEnd },
    });
  return dailyLimit - 1;
};
