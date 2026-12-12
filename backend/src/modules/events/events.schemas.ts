import { z } from 'zod';

const requiredText = (label: string) => z.string().trim().min(1, `${label} is required`);

/** True for amounts like 10, 10.5 and 10.55, false for 10.555. */
const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;

export const createEventSchema = z.object({
  code: requiredText('Code').toUpperCase(),
  name: requiredText('Name'),
  description: z.string().trim().optional(),
  venue: requiredText('Venue'),
  category: requiredText('Category'),
  startsAt: z.iso
    .datetime({ offset: true, message: 'startsAt must be an ISO 8601 date-time' })
    .transform((value) => new Date(value))
    .refine((date) => date.getTime() > Date.now(), 'Event must start in the future'),
  price: z
    .number('Price must be a number')
    .nonnegative('Price cannot be negative')
    .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places'),
  seatsAvailable: z
    .number('Seats must be a number')
    .int('Seats must be a whole number')
    .nonnegative('Seats cannot be negative'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
