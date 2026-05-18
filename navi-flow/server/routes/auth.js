import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import {
  signAccessToken,
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  REFRESH_COOKIE,
} from "../lib/auth.js";
import { auth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimits.js";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/schemas.js";
import { logger } from "../lib/logger.js";

const router = Router();

const publicUser = (u) => ({ id: u.id, email: u.email, role: u.role });

// ── Register ──────────────────────────────────────────────
router.post("/register", authLimiter, validate({ body: registerSchema }), async (req, res) => {
  const { email, password } = req.body;

  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) return res.status(409).json({ error: "Email already registered" });

  const id = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(password, 12);

  await db.insert(schema.users).values({ id, email, passwordHash });

  const accessToken = signAccessToken(id, "user");
  const refreshToken = await issueRefreshToken(id);
  setAuthCookies(res, { accessToken, refreshToken });

  res.json({ user: { id, email, role: "user" } });
});

// ── Login ─────────────────────────────────────────────────
router.post("/login", authLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.body;

  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  // Constant-ish-time response: always run bcrypt to avoid timing-based email enumeration
  const dummyHash = "$2a$12$abcdefghijklmnopqrstuvwxyz0123456789012345678901234";
  const ok = user
    ? await bcrypt.compare(password, user.passwordHash)
    : await bcrypt.compare(password, dummyHash);

  if (!user || !ok) return res.status(401).json({ error: "Invalid credentials" });

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = await issueRefreshToken(user.id);
  setAuthCookies(res, { accessToken, refreshToken });

  res.json({ user: publicUser(user) });
});

// ── Refresh ───────────────────────────────────────────────
router.post("/refresh", async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) return res.status(401).json({ error: "No refresh token" });

  const result = await rotateRefreshToken(token);
  if (!result) {
    clearAuthCookies(res);
    return res.status(401).json({ error: "Refresh failed" });
  }

  const user = await db.query.users.findFirst({ where: eq(schema.users.id, result.userId) });
  if (!user) {
    clearAuthCookies(res);
    return res.status(401).json({ error: "User not found" });
  }

  const accessToken = signAccessToken(user.id, user.role);
  setAuthCookies(res, { accessToken, refreshToken: result.newRefreshToken });
  res.json({ user: publicUser(user) });
});

// ── Logout ────────────────────────────────────────────────
router.post("/logout", async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) await revokeRefreshToken(token);
  clearAuthCookies(res);
  res.json({ ok: true });
});

// ── Me ────────────────────────────────────────────────────
router.get("/me", auth, async (req, res) => {
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, req.userId) });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(publicUser(user));
});

// ── Forgot password (always returns 200 — don't leak existence) ──
router.post(
  "/forgot-password",
  authLimiter,
  validate({ body: forgotPasswordSchema }),
  async (req, res) => {
    const { email } = req.body;
    const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });

    if (user) {
      const raw = crypto.randomBytes(32).toString("base64url");
      const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
      await db.insert(schema.passwordResetTokens).values({
        id: crypto.randomUUID(),
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1h
      });

      // TODO Day 4: send via Resend. For now, log it.
      const link = `${process.env.FRONTEND_ORIGIN}/reset-password?token=${raw}`;
      logger.info({ email, link }, "Password reset link issued");
    }

    res.json({ ok: true });
  },
);

// ── Reset password ────────────────────────────────────────
router.post("/reset-password", validate({ body: resetPasswordSchema }), async (req, res) => {
  const { token, newPassword } = req.body;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const record = await db.query.passwordResetTokens.findFirst({
    where: eq(schema.passwordResetTokens.tokenHash, tokenHash),
  });
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ error: "Invalid or expired token" });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.update(schema.users).set({ passwordHash }).where(eq(schema.users.id, record.userId));
  await db
    .update(schema.passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(eq(schema.passwordResetTokens.id, record.id));

  res.json({ ok: true });
});

export default router;
