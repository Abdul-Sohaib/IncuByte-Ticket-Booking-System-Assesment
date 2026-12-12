import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(40).toUpperCase(),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().min(1, 'Category is required').max(60).toLowerCase(),
  startsAt: z.coerce.date({ message: 'Valid start date/time is required' }),
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative'),
  availableSeats: z
    .number()
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1).max(40).toUpperCase().optional(),
    name: z.string().trim().min(1).max(150).optional(),
    venue: z.string().trim().min(1).max(150).optional(),
    category: z.string().trim().min(1).max(60).toLowerCase().optional(),
    startsAt: z.coerce.date({ message: 'Valid start date/time is required' }).optional(),
    ticketPrice: z.number().min(0, 'Ticket price cannot be negative').optional(),
    availableSeats: z
      .number()
      .int('Available seats must be a whole number')
      .min(0, 'Available seats cannot be negative')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const searchEventsSchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
