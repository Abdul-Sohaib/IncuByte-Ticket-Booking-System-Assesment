import { Event, type EventDocument } from './event.model';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from './events.schemas';

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const eventsRepository = {
  async findById(id: string): Promise<EventDocument | null> {
    return Event.findById(id);
  },

  async findByCode(eventCode: string): Promise<EventDocument | null> {
    return Event.findOne({ eventCode: eventCode.toUpperCase() });
  },

  async create(input: CreateEventInput): Promise<EventDocument> {
    return Event.create(input);
  },

  async findUpcoming(now: Date): Promise<EventDocument[]> {
    return Event.find({ startsAt: { $gt: now } }).sort({ startsAt: 1 });
  },

  async searchUpcoming(filters: SearchEventsInput, now: Date): Promise<EventDocument[]> {
    const query: Record<string, unknown> = {};

    if (filters.name) {
      query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
    }
    if (filters.venue) {
      query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
    }
    if (filters.category) {
      query.category = { $regex: `^${escapeRegex(filters.category)}$`, $options: 'i' };
    }

    const startsAtFilter: Record<string, Date> = {
      $gt: filters.startDate && filters.startDate > now ? filters.startDate : now,
    };
    if (filters.endDate) {
      startsAtFilter.$lte = filters.endDate;
    }
    query.startsAt = startsAtFilter;

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (filters.minPrice !== undefined) priceFilter.$gte = filters.minPrice;
      if (filters.maxPrice !== undefined) priceFilter.$lte = filters.maxPrice;
      query.ticketPrice = priceFilter;
    }

    return Event.find(query).sort({ startsAt: 1 });
  },

  async updateById(id: string, input: UpdateEventInput): Promise<EventDocument | null> {
    return Event.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true }
    );
  },

  async addSeats(id: string, seats: number): Promise<EventDocument | null> {
    return Event.findByIdAndUpdate(
      id,
      { $inc: { availableSeats: seats } },
      { returnDocument: 'after', runValidators: true }
    );
  },

  async deleteById(id: string): Promise<EventDocument | null> {
    return Event.findByIdAndDelete(id);
  },
};
