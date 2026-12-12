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

  async findUpcoming(now: Date, page = 1, limit = 12): Promise<{ items: EventDocument[]; total: number }> {
    const query = { startsAt: { $gt: now } };
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Event.find(query).sort({ startsAt: 1 }).skip(skip).limit(limit),
      Event.countDocuments(query),
    ]);
    return { items, total };
  },

  async searchUpcoming(
    filters: SearchEventsInput,
    now: Date
  ): Promise<{ items: EventDocument[]; total: number }> {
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

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 12;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Event.find(query).sort({ startsAt: 1 }).skip(skip).limit(limit),
      Event.countDocuments(query),
    ]);
    return { items, total };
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
