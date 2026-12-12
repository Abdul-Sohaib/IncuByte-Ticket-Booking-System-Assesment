import { useCallback, useEffect, useState } from 'react';
import { bookingsApi } from '../services/bookings-api';
import type { BookingItem } from '../types/api';
import { formatInr } from '../utils/format';

const PAGE_SIZE = 10;

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [page, setPage] = useState(1);
  const [now] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadBookings = useCallback(async (targetPage = page) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings(targetPage, PAGE_SIZE);
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    bookingsApi
      .myBookings(page, PAGE_SIZE)
      .then((data) => {
        if (!cancelled) setBookings(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load bookings');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  async function handleCancel(bookingId: string) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    setCancellingId(bookingId);
    setError(null);
    setFeedback(null);
    try {
      await bookingsApi.cancel(bookingId);
      setFeedback('Booking cancelled and seats restored.');
      await loadBookings(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold text-gray-900">My Bookings</h1>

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
        <p className="text-sm text-gray-600">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          {page > 1 ? 'No more bookings on this page.' : 'You have not made any bookings yet.'}
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const eventStartsAt = booking.event ? new Date(booking.event.startsAt).getTime() : 0;
            const canCancel =
              booking.status === 'CONFIRMED' && (!booking.event || eventStartsAt > now);

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-3 rounded border border-gray-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-gray-900">
                      {booking.event?.name || 'Event'}
                    </h2>
                    <span
                      className={
                        booking.status === 'CONFIRMED'
                          ? 'rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800'
                          : 'rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600'
                      }
                    >
                      {booking.status}
                    </span>
                  </div>

                  {booking.event && (
                    <p className="mt-1 text-sm text-gray-600">
                      {booking.event.venue} ·{' '}
                      {new Date(booking.event.startsAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-gray-500">
                    {booking.tickets} ticket(s) × {formatInr(booking.unitPrice)} ={' '}
                    <span className="font-semibold text-gray-900">
                      {formatInr(booking.totalPrice)}
                    </span>{' '}
                    · Booked on{' '}
                    {new Date(booking.bookedAt).toLocaleDateString('en-IN', {
                      dateStyle: 'medium',
                    })}
                  </p>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {(page > 1 || bookings.length === PAGE_SIZE) && (
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={page === 1 || isLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">Page {page}</span>
          <button
            type="button"
            disabled={bookings.length < PAGE_SIZE || isLoading}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
