import { useState } from 'react';
import type { EventItem } from '../types/api';

interface EventCardProps {
  event: EventItem;
  onBook: (eventId: string, tickets: number) => Promise<void>;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [isBooking, setIsBooking] = useState(false);

  const hasStarted = new Date(event.startsAt).getTime() <= Date.now();
  const isSoldOut = event.availableSeats <= 0;
  const isDisabled = isSoldOut || hasStarted || isBooking;
  const parsedTickets = Number.parseInt(ticketsInput, 10);
  const validTickets = Number.isNaN(parsedTickets) || parsedTickets < 1 ? 1 : parsedTickets;

  async function handleBook() {
    setIsBooking(true);
    try {
      await onBook(event.id, validTickets);
      setTicketsInput('1');
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <div className="flex flex-col justify-between rounded border border-gray-200 bg-white p-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-gray-500">
          <span className="rounded bg-gray-100 px-2 py-0.5 font-medium uppercase text-gray-700">
            {event.category}
          </span>
          <span className="font-mono">{event.eventCode}</span>
        </div>

        <h2 className="text-base font-semibold text-gray-900">{event.name}</h2>
        <p className="mt-1 text-sm text-gray-600">{event.venue}</p>
        <p className="mt-1 text-xs text-gray-500">
          {new Date(event.startsAt).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </p>
      </div>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="font-semibold text-gray-900">{formatInr(event.ticketPrice)}</span>
          <span className={isSoldOut ? 'font-medium text-red-600' : 'text-gray-600'}>
            {isSoldOut ? 'Sold out' : `${event.availableSeats} seats left`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor={`qty-${event.id}`} className="sr-only">
            Tickets for {event.name}
          </label>
          <input
            id={`qty-${event.id}`}
            type="number"
            min={1}
            max={Math.max(1, event.availableSeats)}
            value={ticketsInput}
            disabled={isDisabled}
            onChange={(e) => setTicketsInput(e.target.value)}
            onBlur={() => setTicketsInput(String(validTickets))}
            className="w-20 rounded border border-gray-300 px-2 py-1.5 text-sm disabled:bg-gray-100"
          />
          <button
            type="button"
            disabled={isDisabled}
            onClick={handleBook}
            className="flex-1 rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            {isSoldOut ? 'Sold Out' : hasStarted ? 'Started' : isBooking ? 'Booking...' : 'Book'}
          </button>
        </div>
      </div>
    </div>
  );
}
