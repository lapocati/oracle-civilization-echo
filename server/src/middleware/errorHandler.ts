import type { Request, Response, NextFunction } from 'express';
import { pickRandomFallback } from '@shared/oracleFallbacks.js';
import type { ApiErrorResponse } from '@shared/types.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error('[API Error]', err);
  const message = err instanceof Error ? err.message : '未知错误';
  const body: ApiErrorResponse = {
    ok: false,
    fallback: true,
    oracleSpeech: pickRandomFallback(),
    message,
  };
  res.status(502).json(body);
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
