import { eq } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { verifyAccessToken, ACCESS_COOKIE } from "../lib/auth.js";

/**
 * Reads the access token from cookies (preferred) or Authorization header (fallback for tooling/curl).
 * Populates req.userId and req.userRole on success.
 */
export const auth = (req, res, next) => {
  const cookieToken = req.cookies?.[ACCESS_COOKIE];
  const header = req.headers.authorization || "";
  const bearerToken = header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = cookieToken || bearerToken;

  if (!token) return res.status(401).json({ error: "Not authenticated" });

  try {
    const decoded = verifyAccessToken(token);
    req.userId = decoded.sub;
    req.userRole = decoded.role || "user";
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
};

/**
 * Requires admin role. Re-checks DB so a token issued before a role change
 * (e.g. demotion) doesn't grant admin access.
 */
export const adminOnly = async (req, res, next) => {
  const user = await db.query.users.findFirst({
    where: eq(schema.users.id, req.userId),
    columns: { role: true },
  });
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
};
