import pino from "pino";
import { env, isProd } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  // Pretty-print in dev only; JSON in prod (for log aggregators)
  transport: isProd
    ? undefined
    : { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss" } },
  // Never log secrets even if someone passes them in by accident
  redact: {
    paths: [
      "password",
      "passwordHash",
      "*.password",
      "*.passwordHash",
      "req.headers.authorization",
      "req.headers.cookie",
      'req.body.password',
      'req.body.newPassword',
    ],
    censor: "[redacted]",
  },
});
