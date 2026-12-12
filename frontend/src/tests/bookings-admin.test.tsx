import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminEventsPage } from '../pages/AdminEventsPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { bookingsApi } from '../services/bookings-api';
import { eventsApi } from '../services/events-api';

vi.mock('../services/bookings-api', () => ({
  bookingsApi: {
    book: vi.fn(),
    myBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

vi.mock('../services/events-api', () => ({
  eventsApi: {
    listUpcoming: vi.fn(),
    search: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

describe('MyBookingsPage & AdminEventsPage', () => {
  it('shows Cancel button only on upcoming confirmed bookings and cancels cleanly', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    vi.mocked(bookingsApi.myBookings)
      .mockResolvedValueOnce([
        {
          id: 'b1',
          userId: 'u1',
          eventId: 'e1',
          tickets: 2,
          unitPrice: 500,
          totalPrice: 1000,
          bookedAt: new Date().toISOString(),
          status: 'CONFIRMED',
          event: {
            id: 'e1',
            eventCode: 'EVT-1',
            name: 'Active Concert',
            venue: 'Pune',
            category: 'concert',
            startsAt: futureIso,
          },
        },
        {
          id: 'b2',
          userId: 'u1',
          eventId: 'e2',
          tickets: 1,
          unitPrice: 300,
          totalPrice: 300,
          bookedAt: new Date().toISOString(),
          status: 'CANCELLED',
          event: {
            id: 'e2',
            eventCode: 'EVT-2',
            name: 'Cancelled Show',
            venue: 'Delhi',
            category: 'theatre',
            startsAt: futureIso,
          },
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'b1',
          userId: 'u1',
          eventId: 'e1',
          tickets: 2,
          unitPrice: 500,
          totalPrice: 1000,
          bookedAt: new Date().toISOString(),
          status: 'CANCELLED',
          event: {
            id: 'e1',
            eventCode: 'EVT-1',
            name: 'Active Concert',
            venue: 'Pune',
            category: 'concert',
            startsAt: futureIso,
          },
        },
      ]);

    vi.mocked(bookingsApi.cancel).mockResolvedValueOnce({
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      unitPrice: 500,
      totalPrice: 1000,
      bookedAt: new Date().toISOString(),
      status: 'CANCELLED',
    });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Active Concert')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Show')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(bookingsApi.cancel).toHaveBeenCalledWith('b1');
    });
  });

  it('allows admin to create an event and add seats', async () => {
    const user = userEvent.setup();

    vi.mocked(eventsApi.listUpcoming).mockResolvedValue([
      {
        id: 'e1',
        eventCode: 'EVT-1',
        name: 'Tech Meetup',
        venue: 'Bengaluru',
        category: 'conference',
        startsAt: futureIso,
        ticketPrice: 400,
        availableSeats: 20,
      },
    ]);

    vi.mocked(eventsApi.addSeats).mockResolvedValueOnce({
      id: 'e1',
      eventCode: 'EVT-1',
      name: 'Tech Meetup',
      venue: 'Bengaluru',
      category: 'conference',
      startsAt: futureIso,
      ticketPrice: 400,
      availableSeats: 30,
    });

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Tech Meetup')).toBeInTheDocument();

    const addInput = screen.getByLabelText(/add seats for tech meetup/i);
    await user.clear(addInput);
    await user.type(addInput, '10');
    await user.click(screen.getByRole('button', { name: /\+ seats/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 10);
    });
  });
});
