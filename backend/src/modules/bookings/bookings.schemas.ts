import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number('Tickets must be a number')
    .int('Tickets must be a whole number')
    .positive('Tickets must be at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
