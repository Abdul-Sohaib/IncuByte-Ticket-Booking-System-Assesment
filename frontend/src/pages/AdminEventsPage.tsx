import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { eventsApi, type EventFormPayload } from '../services/events-api';
import type { EventItem } from '../types/api';
import { formatInr } from '../utils/format';

const initialForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  ticketPrice: '',
  availableSeats: '',
};

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await eventsApi.listUpcoming(1, 50);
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
      .listUpcoming(1, 50)
      .then((data) => {
        if (!cancelled) setEvents(data);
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

  function startEdit(event: EventItem) {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: new Date(event.startsAt).toISOString().slice(0, 16),
      ticketPrice: String(event.ticketPrice),
      availableSeats: String(event.availableSeats),
    });
    setFeedback(null);
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(initialForm);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setFeedback(null);

    const payload: EventFormPayload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      startsAt: new Date(form.startsAt).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      availableSeats: Number.parseInt(form.availableSeats, 10),
    };

    try {
      if (editingId) {
        await eventsApi.update(editingId, payload);
        setFeedback('Event updated successfully.');
      } else {
        await eventsApi.create(payload);
        setFeedback('Event created successfully.');
      }
      resetForm();
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddSeats(eventId: string) {
    const seats = Number.parseInt(seatInputs[eventId] || '0', 10);
    if (Number.isNaN(seats) || seats < 1) {
      setError('Please enter a valid seat count (at least 1).');
      return;
    }

    setError(null);
    setFeedback(null);
    try {
      await eventsApi.addSeats(eventId, seats);
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      setFeedback(`Added ${seats} seat(s).`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  }

  async function handleDelete(eventId: string, name: string) {
    if (!window.confirm(`Delete "${name}"?`)) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await eventsApi.remove(eventId);
      setFeedback('Event deleted.');
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold text-gray-900">Manage Events (Admin)</h1>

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

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded border border-gray-200 bg-white p-4"
      >
        <h2 className="mb-3 text-base font-semibold text-gray-900">
          {editingId ? 'Edit Event' : 'Create New Event'}
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          <div>
            <label htmlFor="ev-code" className="mb-1 block text-xs font-medium text-gray-700">
              Event Code
            </label>
            <input
              id="ev-code"
              type="text"
              required
              placeholder="e.g. CONF-2027"
              value={form.eventCode}
              onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ev-name" className="mb-1 block text-xs font-medium text-gray-700">
              Event Name
            </label>
            <input
              id="ev-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ev-venue" className="mb-1 block text-xs font-medium text-gray-700">
              Venue
            </label>
            <input
              id="ev-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ev-category" className="mb-1 block text-xs font-medium text-gray-700">
              Category
            </label>
            <select
              id="ev-category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label htmlFor="ev-start" className="mb-1 block text-xs font-medium text-gray-700">
              Start Date & Time
            </label>
            <input
              id="ev-start"
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
              className="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="ev-price" className="mb-1 block text-xs font-medium text-gray-700">
                Price (₹)
              </label>
              <input
                id="ev-price"
                type="number"
                min={0}
                required
                value={form.ticketPrice}
                onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ev-seats" className="mb-1 block text-xs font-medium text-gray-700">
                Seats
              </label>
              <input
                id="ev-seats"
                type="number"
                min={0}
                required
                value={form.availableSeats}
                onChange={(e) => setForm((f) => ({ ...f, availableSeats: e.target.value }))}
                className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded bg-gray-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {isLoading ? (
        <p className="text-sm text-gray-600">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          No upcoming events found.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between gap-3 rounded border border-gray-200 bg-white p-4 md:flex-row md:items-center"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="font-mono font-medium">{ev.eventCode}</span>
                  <span>·</span>
                  <span className="uppercase">{ev.category}</span>
                </div>
                <h3 className="text-base font-semibold text-gray-900">{ev.name}</h3>
                <p className="text-sm text-gray-600">
                  {ev.venue} · {formatInr(ev.ticketPrice)} · {ev.availableSeats} seats left
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={`add-seats-${ev.id}`} className="sr-only">
                  Add seats for {ev.name}
                </label>
                <input
                  id={`add-seats-${ev.id}`}
                  type="number"
                  min={1}
                  placeholder="Seats"
                  value={seatInputs[ev.id] || ''}
                  onChange={(e) =>
                    setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                  }
                  className="w-20 rounded border border-gray-300 px-2 py-1 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleAddSeats(ev.id)}
                  className="rounded border border-gray-300 px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-100"
                >
                  + Seats
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(ev)}
                  className="rounded border border-gray-300 px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(ev.id, ev.name)}
                  className="rounded border border-red-300 px-2.5 py-1 text-sm text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
