import { z } from 'zod';

export const createEventSchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string().optional(),
  venue: z.string(),
  category: z.string(),
  startsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  price: z.number(),
  seatsAvailable: z.number(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
