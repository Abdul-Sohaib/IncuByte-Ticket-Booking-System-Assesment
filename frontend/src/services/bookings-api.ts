import type { BookingItem } from '../types/api';
import { apiClient } from './api-client';

export const bookingsApi = {
  async book(eventId: string, tickets: number): Promise<BookingItem> {
    const { data } = await apiClient.post<{ booking: BookingItem }>(`/events/${eventId}/book`, {
      tickets,
    });
    return data.booking;
  },

  async myBookings(page = 1, limit = 10): Promise<BookingItem[]> {
    const { data } = await apiClient.get<{ bookings: BookingItem[] }>('/bookings/me', {
      params: { page, limit },
    });
    return data.bookings;
  },

  async cancel(bookingId: string): Promise<BookingItem> {
    const { data } = await apiClient.post<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`);
    return data.booking;
  },
};
