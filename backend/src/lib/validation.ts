import type { z, ZodType } from 'zod';
import { AppError } from '../errors/AppError';

/** Parses data with the schema, or throws a 400 AppError listing each invalid field. */
export function parseOrThrow<T extends ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new AppError(400, 'Validation failed', details);
  }

  return result.data;
}

/**
 * Zod error option that tells "missing" apart from "wrong type", e.g.
 * z.string({ error: requiredOr('Name', 'Name must be text') }).
 */
export const requiredOr =
  (label: string, wrongTypeMessage: string) =>
  (issue: { input: unknown }): string =>
    issue.input === undefined ? `${label} is required` : wrongTypeMessage;
