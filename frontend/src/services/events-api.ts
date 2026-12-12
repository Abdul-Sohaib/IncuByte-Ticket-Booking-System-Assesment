import type { EventItem } from '../types/api';
import { apiClient } from './api-client';

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface EventFormPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
}

export const eventsApi = {
  async listUpcoming(page = 1, limit = 9): Promise<EventItem[]> {
    const { data } = await apiClient.get<{ events: EventItem[] }>('/events', {
      params: { page, limit },
    });
    return data.events;
  },

  async search(params: EventSearchParams, page = 1, limit = 9): Promise<EventItem[]> {
    const cleanParams: Record<string, string | number> = { page, limit };
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        cleanParams[key] = value;
      }
    }
    const { data } = await apiClient.get<{ events: EventItem[] }>('/events/search', {
      params: cleanParams,
    });
    return data.events;
  },

  async create(payload: EventFormPayload): Promise<EventItem> {
    const { data } = await apiClient.post<{ event: EventItem }>('/events', payload);
    return data.event;
  },

  async update(id: string, payload: Partial<EventFormPayload>): Promise<EventItem> {
    const { data } = await apiClient.put<{ event: EventItem }>(`/events/${id}`, payload);
    return data.event;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/events/${id}`);
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const { data } = await apiClient.post<{ event: EventItem }>(`/events/${id}/add-seats`, {
      seats,
    });
    return data.event;
  },
};
