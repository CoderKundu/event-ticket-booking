import { z } from 'zod';
import { requiredOr } from '../../lib/validation';

const requiredText = (label: string) =>
  z.string({ error: requiredOr(label, `${label} must be text`) }).trim().min(1, `${label} is required`);

const wholeSeats = z.number({ error: requiredOr('Seats', 'Seats must be a number') }).int('Seats must be a whole number');

/** True for amounts like 10, 10.5 and 10.55, false for 10.555. */
const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;

export const createEventSchema = z.object({
  code: requiredText('Code').toUpperCase(),
  name: requiredText('Name'),
  description: z.string().trim().optional(),
  venue: requiredText('Venue'),
  category: requiredText('Category'),
  startsAt: z.iso
    .datetime({ offset: true, error: requiredOr('Start date and time', 'startsAt must be an ISO 8601 date-time') })
    .transform((value) => new Date(value))
    .refine((date) => date.getTime() > Date.now(), 'Event must start in the future'),
  price: z
    .number({ error: requiredOr('Price', 'Price must be a number') })
    .nonnegative('Price cannot be negative')
    .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places'),
  seatsAvailable: wholeSeats.nonnegative('Seats cannot be negative'),
});

/** Any subset of the event fields except seats, which only add-seats and bookings may change. */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((input) => Object.keys(input).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({
  seats: wholeSeats.positive('Seats must be greater than zero'),
});

const optionalText = z.string().trim().min(1).optional();
const optionalAmount = z.coerce.number('Must be a number').nonnegative('Cannot be negative').optional();
const optionalDay = z.iso.date('Must be a date in YYYY-MM-DD format').optional();

/** Query-string filters for search; every one is optional and they combine with AND. */
export const searchEventsSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: optionalText,
    from: optionalDay,
    to: optionalDay,
    minPrice: optionalAmount,
    maxPrice: optionalAmount,
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((q) => q.from === undefined || q.to === undefined || q.from <= q.to, {
    message: 'from cannot be after to',
    path: ['from'],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
