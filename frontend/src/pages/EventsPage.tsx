import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EventCard } from '../components/EventCard';
import { bookingsApi } from '../services/bookings-api';
import { eventsApi, type EventSearchParams } from '../services/events-api';
import type { EventItem } from '../types/api';

const emptyFilters: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const PAGE_SIZE = 9;

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(emptyFilters);
  const [page, setPage] = useState(1);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadEvents = useCallback(async (targetPage = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await eventsApi.listUpcoming(targetPage, PAGE_SIZE);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    eventsApi
      .listUpcoming(1, PAGE_SIZE)
      .then((data) => {
        if (!cancelled) setEvents(data ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load events');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setFeedback(null);
    setIsSearching(true);
    setPage(1);
    try {
      const data = await eventsApi.search(filters, 1, PAGE_SIZE);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleClear() {
    setFilters(emptyFilters);
    setIsSearching(false);
    setPage(1);
    setFeedback(null);
    await loadEvents(1);
  }

  async function handlePageChange(nextPage: number) {
    setPage(nextPage);
    setIsLoading(true);
    setError(null);
    try {
      const data = isSearching
        ? await eventsApi.search(filters, nextPage, PAGE_SIZE)
        : await eventsApi.listUpcoming(nextPage, PAGE_SIZE);
      setEvents(data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load page');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleBook(eventId: string, tickets: number) {
    setError(null);
    setFeedback(null);
    try {
      const booking = await bookingsApi.book(eventId, tickets);
      setFeedback(
        `Booked ${booking.tickets} ticket(s) for ₹${booking.totalPrice.toLocaleString('en-IN')}.`
      );
      await handlePageChange(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold text-gray-900">Upcoming Events</h1>

      <form
        onSubmit={handleSearch}
        className="mb-6 grid grid-cols-1 gap-3 rounded border border-gray-200 bg-white p-4 sm:grid-cols-2 md:grid-cols-4"
      >
        <div>
          <label htmlFor="filter-name" className="mb-1 block text-xs font-medium text-gray-700">
            Search Name
          </label>
          <input
            id="filter-name"
            type="text"
            placeholder="e.g. Summit"
            value={filters.name}
            onChange={(e) => setFilters((f) => ({ ...f, name: e.target.value }))}
            className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="mb-1 block text-xs font-medium text-gray-700">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="e.g. Mumbai"
            value={filters.venue}
            onChange={(e) => setFilters((f) => ({ ...f, venue: e.target.value }))}
            className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-gray-700">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-gray-700">
              Min ₹
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              value={filters.minPrice}
              onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-gray-700">
              Max ₹
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-start-date" className="mb-1 block text-xs font-medium text-gray-700">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
            className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="mb-1 block text-xs font-medium text-gray-700">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
            className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            className="rounded bg-gray-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
          >
            Clear
          </button>
        </div>
      </form>

      {feedback && (
        <div
          role="status"
          className="mb-4 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-gray-600">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          No upcoming events found.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={handleBook} />
            ))}
          </div>

          {(page > 1 || events.length === PAGE_SIZE) && (
            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                disabled={page === 1 || isLoading}
                onClick={() => handlePageChange(Math.max(1, page - 1))}
                className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">Page {page}</span>
              <button
                type="button"
                disabled={events.length < PAGE_SIZE || isLoading}
                onClick={() => handlePageChange(page + 1)}
                className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
