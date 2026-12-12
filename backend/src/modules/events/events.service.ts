import mongoose from 'mongoose';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors/AppError';
import { bookingsRepository } from '../bookings/bookings.repository';
import type { EventDocument } from './event.model';
import { eventsRepository } from './events.repository';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from './events.schemas';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(event: EventDocument): EventDto {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPrice: event.ticketPrice,
    availableSeats: event.availableSeats,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

function assertValidObjectId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new BadRequestError('Invalid event ID format', 'INVALID_ID');
  }
}

export const eventsService = {
  async createEvent(input: CreateEventInput, now = new Date()): Promise<EventDto> {
    if (input.startsAt <= now) {
      throw new BadRequestError('Event start date/time must be in the future', 'PAST_EVENT_DATE');
    }

    const existing = await eventsRepository.findByCode(input.eventCode);
    if (existing) {
      throw new ConflictError('An event with this event code already exists', 'EVENT_CODE_EXISTS');
    }

    const created = await eventsRepository.create(input);
    return toEventDto(created);
  },

  async listUpcomingEvents(page = 1, limit = 12, now = new Date()) {
    const { items, total } = await eventsRepository.findUpcoming(now, page, limit);
    return {
      events: items.map(toEventDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async searchEvents(filters: SearchEventsInput, now = new Date()) {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestError('Minimum price cannot exceed maximum price', 'INVALID_PRICE_RANGE');
    }

    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      throw new BadRequestError('Start date cannot be after end date', 'INVALID_DATE_RANGE');
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 12;
    const { items, total } = await eventsRepository.searchUpcoming(filters, now);
    return {
      events: items.map(toEventDto),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    assertValidObjectId(id);

    const existing = await eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeOwner = await eventsRepository.findByCode(input.eventCode);
      if (codeOwner && codeOwner._id.toString() !== id) {
        throw new ConflictError('An event with this event code already exists', 'EVENT_CODE_EXISTS');
      }
    }

    const updated = await eventsRepository.updateById(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return toEventDto(updated);
  },

  async addSeats(id: string, seats: number): Promise<EventDto> {
    assertValidObjectId(id);

    const updated = await eventsRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return toEventDto(updated);
  },

  async deleteEvent(id: string): Promise<void> {
    assertValidObjectId(id);

    const hasConfirmed = await bookingsRepository.hasConfirmedBookingsForEvent(id);
    if (hasConfirmed) {
      throw new ConflictError(
        'Cannot delete an event that has confirmed bookings',
        'EVENT_HAS_BOOKINGS'
      );
    }

    const deleted = await eventsRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  },
};
