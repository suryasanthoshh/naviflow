import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'ValidationError',
      issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }
  const status = (err && typeof err === 'object' && 'status' in err && typeof err.status === 'number')
    ? (err.status as number)
    : 500;
  const message = err instanceof Error ? err.message : 'Unknown error';
  if (status >= 500) console.error('[server]', err);
  res.status(status).json({ error: message });
};

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
