import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiClientError } from '../api/client';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  updateEvent,
} from '../api/eventApi';
import { Alert } from '../components/common/Alert';
import type { EventCategory, EventItem } from '../types';
import {
  formatCurrency,
  formatUtcDateTime,
  isValidEventCode,
} from '../utils/validation';

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create form state
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<EventCategory>('CONCERT');
  const [startAt, setStartAt] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [seatsAvailable, setSeatsAvailable] = useState('100');

  // Edit & add-seats state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [seatsToAdd, setSeatsToAdd] = useState<Record<string, string>>({});

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listUpcomingEvents(1, 50);
      setEvents(res.events);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to load events.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isValidEventCode(eventCode)) {
      setError('Event code must contain only uppercase letters, numbers, and hyphens.');
      return;
    }

    if (!startAt) {
      setError('Start date/time is required.');
      return;
    }

    try {
      await createEvent({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        startAt: new Date(startAt).toISOString(),
        ticketPrice: Number(ticketPrice),
        seatsAvailable: Number(seatsAvailable),
      });
      setSuccess(`Event ${eventCode.trim()} created.`);
      setEventCode('');
      setName('');
      setVenue('');
      setStartAt('');
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to create event.');
      }
    }
  };

  const startEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setEditName(ev.name);
    setEditVenue(ev.venue);
    setEditPrice(String(ev.ticketPrice));
  };

  const handleUpdate = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await updateEvent(id, {
        name: editName.trim(),
        venue: editVenue.trim(),
        ticketPrice: Number(editPrice),
      });
      setEditingId(null);
      setSuccess('Event updated.');
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to update event.');
      }
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteEvent(id);
      setSuccess('Event deleted.');
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to delete event.');
      }
    }
  };

  const handleAddSeats = async (id: string) => {
    setError(null);
    setSuccess(null);
    const amount = Number(seatsToAdd[id] ?? 0);
    if (!Number.isInteger(amount) || amount < 1) {
      setError('Seats to add must be a positive integer.');
      return;
    }
    try {
      await addEventSeats(id, amount);
      setSeatsToAdd((prev) => ({ ...prev, [id]: '' }));
      setSuccess(`Added ${amount} seat(s).`);
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to add seats.');
      }
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Event Management</h1>
        <p className="text-sm text-slate-600">
          Create, update, delete events, and add seat capacity.
        </p>
      </div>

      {error && <Alert variant="error" message={error} />}
      {success && <Alert variant="success" message={success} />}

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-semibold text-slate-900">Create New Event</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="admin-code" className="block text-xs font-medium text-slate-700 mb-1">
              Event Code
            </label>
            <input
              id="admin-code"
              type="text"
              required
              placeholder="CONCERT-2026-001"
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="admin-name" className="block text-xs font-medium text-slate-700 mb-1">
              Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="admin-venue" className="block text-xs font-medium text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="admin-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="admin-category" className="block text-xs font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="admin-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
            >
              <option value="CONCERT">CONCERT</option>
              <option value="CONFERENCE">CONFERENCE</option>
              <option value="SPORTS">SPORTS</option>
              <option value="THEATRE">THEATRE</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-start" className="block text-xs font-medium text-slate-700 mb-1">
              Start Date & Time
            </label>
            <input
              id="admin-start"
              type="datetime-local"
              required
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="admin-price" className="block text-xs font-medium text-slate-700 mb-1">
                Price
              </label>
              <input
                id="admin-price"
                type="number"
                min={0.01}
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-seats" className="block text-xs font-medium text-slate-700 mb-1">
                Initial Seats
              </label>
              <input
                id="admin-seats"
                type="number"
                min={0}
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
        >
          Create Event
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Manage Upcoming Events</h2>
        {loading ? (
          <p className="text-sm text-slate-600">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-600">No upcoming events.</p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
            >
              {editingId === ev.id ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    aria-label="Edit event name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    aria-label="Edit event venue"
                    value={editVenue}
                    onChange={(e) => setEditVenue(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    aria-label="Edit ticket price"
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleUpdate(ev.id)}
                      className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md border border-slate-300 px-3 py-1 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {ev.name}{' '}
                      <span className="text-xs font-mono text-slate-500">
                        ({ev.eventCode})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      {ev.venue} • {ev.category} • {formatUtcDateTime(ev.startAt)} •{' '}
                      {formatCurrency(ev.ticketPrice)} • {ev.seatsAvailable} seats
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      placeholder="+Seats"
                      aria-label={`Add seats for ${ev.name}`}
                      value={seatsToAdd[ev.id] ?? ''}
                      onChange={(e) =>
                        setSeatsToAdd((prev) => ({ ...prev, [ev.id]: e.target.value }))
                      }
                      className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddSeats(ev.id)}
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Add Seats
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(ev)}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(ev.id)}
                      className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
