import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env, isProd } from "./lib/env.js";
import { logger } from "./lib/logger.js";
import { globalLimiter } from "./middleware/rateLimits.js";

import authRoutes from "./routes/auth.js";
import tripsRoutes from "./routes/trips.js";
import aiRoutes from "./routes/ai.js";
import metaRoutes from "./routes/meta.js";

const app = express();

// Trust proxy 1 hop — required behind Cloudflare/Fly so rate-limit sees real IPs
app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false })); // CSP will be on the frontend host
app.use(
  cors({
    origin: env.FRONTEND_ORIGIN,
    credentials: true, // required for cookies cross-origin
  }),
);
app.use(express.json({ limit: "1mb" })); // was 5mb — that's how XML-bomb-style DoS happens
app.use(cookieParser());
app.use(globalLimiter);

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    logger.info(
      {
        method: req.method,
        path: req.path,
        status: res.statusCode,
        ms: Date.now() - start,
        userId: req.userId,
      },
      "request",
    );
  });
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/trips", tripsRoutes);
// metaRoutes (public /health) MUST be mounted before aiRoutes, which applies
// router.use(auth) and would otherwise reject any /api/* call that doesn't
// match an aiRoutes path.
app.use("/api", metaRoutes);
app.use("/api", aiRoutes);

// Centralized error handler — always last
app.use((err, req, res, _next) => {
  logger.error({ err: err.message, stack: isProd ? undefined : err.stack }, "Unhandled error");
  if (res.headersSent) return;
  res.status(500).json({ error: "Server error" });
});

app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, "NaviFlow API listening");
});
