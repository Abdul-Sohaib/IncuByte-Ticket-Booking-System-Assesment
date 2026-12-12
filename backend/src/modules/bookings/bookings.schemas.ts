import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ message: 'Ticket count is required' })
    .int('Ticket count must be a whole number')
    .min(1, 'Must book at least 1 ticket'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
