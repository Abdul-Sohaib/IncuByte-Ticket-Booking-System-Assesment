import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { EventsPage } from '../pages/EventsPage';
import { bookingsApi } from '../services/bookings-api';
import { eventsApi } from '../services/events-api';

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

vi.mock('../services/bookings-api', () => ({
  bookingsApi: {
    book: vi.fn(),
    myBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe('EventsPage', () => {
  it('displays upcoming events in INR and disables Book button when sold out', async () => {
    vi.mocked(eventsApi.listUpcoming).mockResolvedValueOnce([
      {
        id: 'e1',
        eventCode: 'CONC-1',
        name: 'Acoustic Night',
        venue: 'Mumbai Hall',
        category: 'concert',
        startsAt: futureIso,
        ticketPrice: 799,
        availableSeats: 5,
      },
      {
        id: 'e2',
        eventCode: 'SOLD-1',
        name: 'Sold Out Show',
        venue: 'Delhi Arena',
        category: 'theatre',
        startsAt: futureIso,
        ticketPrice: 500,
        availableSeats: 0,
      },
    ]);

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Acoustic Night')).toBeInTheDocument();
    expect(screen.getByText(/₹799/)).toBeInTheDocument();
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /book|sold out/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
  });

  it('searches events with filters and books tickets cleanly', async () => {
    const user = userEvent.setup();

    vi.mocked(eventsApi.listUpcoming).mockResolvedValue([
      {
        id: 'e1',
        eventCode: 'CONC-1',
        name: 'Acoustic Night',
        venue: 'Mumbai Hall',
        category: 'concert',
        startsAt: futureIso,
        ticketPrice: 799,
        availableSeats: 5,
      },
    ]);

    vi.mocked(eventsApi.search).mockResolvedValue([
      {
        id: 'e1',
        eventCode: 'CONC-1',
        name: 'Acoustic Night',
        venue: 'Mumbai Hall',
        category: 'concert',
        startsAt: futureIso,
        ticketPrice: 799,
        availableSeats: 5,
      },
    ]);

    vi.mocked(bookingsApi.book).mockResolvedValueOnce({
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      unitPrice: 799,
      totalPrice: 1598,
      bookedAt: new Date().toISOString(),
      status: 'CONFIRMED',
    });

    render(
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    );

    await screen.findByText('Acoustic Night');

    await user.type(screen.getByLabelText(/search name/i), 'Acoustic');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Acoustic' }),
        1,
        9
      );
    });

    const qtyInput = screen.getByLabelText(/tickets for acoustic night/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /^book$/i }));

    await waitFor(() => {
      expect(bookingsApi.book).toHaveBeenCalledWith('e1', 2);
    });
    expect(await screen.findByText(/booked 2 ticket/i)).toBeInTheDocument();
  });
});
