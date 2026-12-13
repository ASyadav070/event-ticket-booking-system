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

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<EventCategory>('CONCERT');
  const [startAt, setStartAt] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [seatsAvailable, setSeatsAvailable] = useState('100');

  // Edit modal state
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editPrice, setEditPrice] = useState('');

  // Add-seats modal state
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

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
      setError(
        'Event code must contain only uppercase letters, numbers, and hyphens.',
      );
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
      setTicketPrice('50');
      setSeatsAvailable('100');
      setShowCreateModal(false);
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to create event.');
      }
    }
  };

  const openEdit = (ev: EventItem) => {
    setEditingEvent(ev);
    setEditName(ev.name);
    setEditVenue(ev.venue);
    setEditPrice(String(ev.ticketPrice));
  };

  const handleEditSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setError(null);
    setSuccess(null);

    try {
      await updateEvent(editingEvent.id, {
        name: editName.trim(),
        venue: editVenue.trim(),
        ticketPrice: Number(editPrice),
      });
      setSuccess(`Event ${editingEvent.eventCode} updated.`);
      setEditingEvent(null);
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to update event.');
      }
    }
  };

  const handleAddSeatsSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!seatsEvent) return;
    setError(null);
    setSuccess(null);

    const count = Number(seatsToAdd);
    if (!Number.isInteger(count) || count < 1) {
      setError('Seats to add must be a positive integer.');
      return;
    }

    try {
      await addEventSeats(seatsEvent.id, count);
      setSuccess(`Added ${count} seat(s) to ${seatsEvent.eventCode}.`);
      setSeatsEvent(null);
      setSeatsToAdd('25');
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to add seats.');
      }
    }
  };

  const handleDelete = async (ev: EventItem) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteEvent(ev.id);
      setSuccess(`Event ${ev.eventCode} deleted.`);
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to delete event.');
      }
    }
  };

  const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-surface-variant pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary-container mb-1">
            Administration
          </p>
          <h1 className="font-headline text-3xl font-bold text-on-surface tracking-tight">
            Event Management
          </h1>
          <p className="text-sm text-secondary mt-1">
            Create, edit, and manage seat inventory for upcoming events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Create Event
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-surface-container-lowest border border-surface-variant p-5">
          <p className="text-xs font-semibold text-secondary">Active Events</p>
          <p className="font-headline text-2xl font-bold text-on-surface mt-1">
            {events.length}
          </p>
        </div>
        <div className="rounded-xl bg-surface-container-lowest border border-surface-variant p-5">
          <p className="text-xs font-semibold text-secondary">
            Total Available Seats
          </p>
          <p className="font-headline text-2xl font-bold text-on-surface mt-1">
            {totalSeats}
          </p>
        </div>
        <div className="rounded-xl bg-surface-container-lowest border border-surface-variant p-5">
          <p className="text-xs font-semibold text-secondary">Categories</p>
          <p className="font-headline text-2xl font-bold text-on-surface mt-1">
            {new Set(events.map((e) => e.category)).size}
          </p>
        </div>
      </div>

      {error && <Alert variant="error" message={error} />}
      {success && <Alert variant="success" message={success} />}

      {loading ? (
        <div className="h-48 rounded-xl bg-surface-container-low border border-surface-variant animate-pulse" />
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-surface-variant bg-surface-container-lowest p-10 text-center">
          <p className="text-sm text-secondary">
            No events found. Click &ldquo;Create Event&rdquo; to add one.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-surface-container-lowest rounded-xl border border-surface-variant overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-variant bg-surface-container-low text-xs font-semibold text-secondary">
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Event</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Start (UTC)</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Seats</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-variant text-sm">
                {events.map((ev) => (
                  <tr
                    key={ev.id}
                    className="hover:bg-surface-container-low/50 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-secondary">
                      {ev.eventCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-on-surface">{ev.name}</p>
                      <p className="text-xs text-secondary">{ev.venue}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex rounded-full bg-secondary-container px-2.5 py-0.5 text-xs font-semibold text-on-secondary-fixed">
                        {ev.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-secondary">
                      {formatUtcDateTime(ev.startAt)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-on-surface">
                      {formatCurrency(ev.ticketPrice)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-on-surface">
                      {ev.seatsAvailable}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsEvent(ev);
                            setSeatsToAdd('25');
                          }}
                          className="px-2.5 py-1.5 rounded-md border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                        >
                          + Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(ev)}
                          className="px-2.5 py-1.5 rounded-md border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(ev)}
                          className="px-2.5 py-1.5 rounded-md border border-error text-xs font-semibold text-error hover:bg-error-container/50 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-4">
            {events.map((ev) => (
              <article
                key={ev.id}
                className="bg-surface-container-lowest rounded-xl border border-surface-variant p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex rounded-full bg-secondary-container px-2.5 py-0.5 text-xs font-semibold text-on-secondary-fixed">
                    {ev.category}
                  </span>
                  <span className="font-mono text-xs text-secondary">
                    {ev.eventCode}
                  </span>
                </div>
                <div>
                  <h2 className="font-headline text-base font-semibold text-on-surface">
                    {ev.name}
                  </h2>
                  <p className="text-xs text-secondary">{ev.venue}</p>
                </div>
                <div className="flex items-center justify-between text-xs text-secondary pt-2 border-t border-surface-variant">
                  <span>{formatCurrency(ev.ticketPrice)}</span>
                  <span>{ev.seatsAvailable} seats</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSeatsEvent(ev);
                      setSeatsToAdd('25');
                    }}
                    className="flex-1 min-h-[38px] rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    + Seats
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className="flex-1 min-h-[38px] rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(ev)}
                    className="flex-1 min-h-[38px] rounded-lg border border-error text-xs font-semibold text-error hover:bg-error-container/50 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-tertiary-fixed/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface-container-lowest border border-surface-variant p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="create-event-title"
                className="font-headline text-xl font-bold text-on-surface"
              >
                Create Event
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close create event modal"
                className="p-1.5 rounded-lg text-secondary hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Event Code
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="JAZZ-2026"
                    value={eventCode}
                    onChange={(e) => setEventCode(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as EventCategory)
                    }
                    className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  >
                    <option value="CONCERT">CONCERT</option>
                    <option value="CONFERENCE">CONFERENCE</option>
                    <option value="SPORTS">SPORTS</option>
                    <option value="THEATRE">THEATRE</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Event Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Venue
                </label>
                <input
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Start Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Ticket Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={ticketPrice}
                    onChange={(e) => setTicketPrice(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Seats Available
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={seatsAvailable}
                    onChange={(e) => setSeatsAvailable(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary cursor-pointer"
                >
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-tertiary-fixed/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-surface-variant p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="edit-event-title"
                className="font-headline text-xl font-bold text-on-surface"
              >
                Edit Event ({editingEvent.eventCode})
              </h2>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                aria-label="Close edit event modal"
                className="p-1.5 rounded-lg text-secondary hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleEditSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Event Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Venue
                </label>
                <input
                  type="text"
                  required
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Ticket Price
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {seatsEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-tertiary-fixed/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-surface-container-lowest border border-surface-variant p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="add-seats-title"
                className="font-headline text-xl font-bold text-on-surface"
              >
                Add Seats ({seatsEvent.eventCode})
              </h2>
              <button
                type="button"
                onClick={() => setSeatsEvent(null)}
                aria-label="Close add seats modal"
                className="p-1.5 rounded-lg text-secondary hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-xs text-secondary mb-4">
              Current available seats: <strong>{seatsEvent.seatsAvailable}</strong>
            </p>
            <form onSubmit={handleAddSeatsSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Seats to Add
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSeatsEvent(null)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary cursor-pointer"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
