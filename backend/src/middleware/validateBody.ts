import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { parseOrThrow } from '../lib/validation';

/** Rejects the request with 400 unless the body matches the schema; otherwise replaces it with the parsed value. */
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.body = parseOrThrow(schema, req.body ?? {});
    next();
  };
}
