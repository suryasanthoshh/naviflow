import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { env, isProd } from "./env.js";
import { logger } from "./logger.js";

const ACCESS_TTL_SECONDS = 15 * 60; // 15 min
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const ACCESS_COOKIE = "nf_access";
export const REFRESH_COOKIE = "nf_refresh";

// ── Cookie helpers ──────────────────────────────────────────
const cookieBase = () => ({
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/",
  domain: env.COOKIE_DOMAIN || undefined,
});

export const setAuthCookies = (res, { accessToken, refreshToken }) => {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...cookieBase(),
    maxAge: ACCESS_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieBase(),
    maxAge: REFRESH_TTL_MS,
    // Refresh cookie only sent to refresh + logout endpoints. Reduces exposure.
    path: "/api/auth",
  });
};

export const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE, cookieBase());
  res.clearCookie(REFRESH_COOKIE, { ...cookieBase(), path: "/api/auth" });
};

// ── Access token ──────────────────────────────────────────
export const signAccessToken = (userId, role) =>
  jwt.sign({ sub: userId, role }, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL_SECONDS });

export const verifyAccessToken = (token) => jwt.verify(token, env.JWT_ACCESS_SECRET);

// ── Refresh token (opaque, hashed in DB) ──────────────────
const hashToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");

export const issueRefreshToken = async (userId) => {
  const raw = crypto.randomBytes(48).toString("base64url");
  const tokenHash = hashToken(raw);
  const id = crypto.randomUUID();
  await db.insert(schema.refreshTokens).values({
    id,
    userId,
    tokenHash,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  // The client only ever sees the raw token. The DB stores the hash.
  // We embed the id so we can look it up cheaply on rotation.
  return `${id}.${raw}`;
};

/**
 * Rotate a refresh token. Returns { userId, newRefreshToken } on success.
 *
 * If the token has already been used (reuse detection), revoke the entire
 * token family. This is the standard pattern for catching stolen refresh tokens.
 */
export const rotateRefreshToken = async (raw) => {
  if (!raw || !raw.includes(".")) return null;
  const [id, secret] = raw.split(".");
  const record = await db.query.refreshTokens.findFirst({
    where: eq(schema.refreshTokens.id, id),
  });
  if (!record) return null;

  // Constant-time-ish check on the hash
  if (record.tokenHash !== hashToken(secret)) return null;

  if (record.expiresAt.getTime() < Date.now()) return null;

  if (record.revokedAt) {
    // Reuse of an already-rotated token. Treat as compromise: revoke whole user's tokens.
    logger.warn({ userId: record.userId }, "Refresh token reuse detected — revoking all");
    await revokeAllForUser(record.userId);
    return null;
  }

  // Rotate: mark old as revoked, issue new
  const newRaw = await issueRefreshToken(record.userId);
  const [newId] = newRaw.split(".");
  await db
    .update(schema.refreshTokens)
    .set({ revokedAt: new Date(), replacedBy: newId })
    .where(eq(schema.refreshTokens.id, id));

  return { userId: record.userId, newRefreshToken: newRaw };
};

export const revokeRefreshToken = async (raw) => {
  if (!raw || !raw.includes(".")) return;
  const [id] = raw.split(".");
  await db
    .update(schema.refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(schema.refreshTokens.id, id));
};

export const revokeAllForUser = async (userId) => {
  await db
    .update(schema.refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(schema.refreshTokens.userId, userId));
};
