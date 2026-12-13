import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { bookTickets } from '../api/bookingApi';
import { ApiClientError } from '../api/client';
import { listUpcomingEvents } from '../api/eventApi';
import { Alert } from '../components/common/Alert';
import { useAuth } from '../contexts/AuthContext';
import type { EventItem } from '../types';
import { getEventImage } from '../utils/eventImages';
import { formatCurrency, formatUtcDateTime } from '../utils/validation';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const stateEvent = (location.state as { event?: EventItem } | null)?.event;
  const [event, setEvent] = useState<EventItem | null>(stateEvent ?? null);
  const [loading, setLoading] = useState(!stateEvent);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (stateEvent || !id) return;
    let active = true;
    setLoading(true);
    listUpcomingEvents(1, 50)
      .then((res) => {
        if (!active) return;
        const found = res.events.find((ev) => ev.id === id) ?? null;
        setEvent(found);
      })
      .catch(() => {
        if (active) setError('Unable to load event details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, stateEvent]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-72 rounded-2xl bg-surface-container-low animate-pulse" />
        <div className="h-48 rounded-2xl bg-surface-container-low animate-pulse" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-surface-variant bg-surface-container-lowest p-10 text-center space-y-4">
        <span className="material-symbols-outlined text-[40px] text-outline">
          event_busy
        </span>
        <h1 className="font-headline text-2xl font-bold text-on-surface">
          Event not found
        </h1>
        <p className="text-sm text-secondary">
          This event may have been removed or is no longer available.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-lg bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary transition-colors"
        >
          Back to Events
        </Link>
      </div>
    );
  }

  const isStarted = new Date(event.startAt).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const maxSelectable = Math.min(10, Math.max(1, event.seatsAvailable));
  const bookDisabled = isStarted || isSoldOut || submitting;

  const handleBook = async () => {
    setError(null);
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > 10) {
      setError('Please select between 1 and 10 tickets.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookTickets(event.id, tickets);
      navigate('/bookings/confirmation', {
        state: {
          booking: res.booking,
          event: {
            ...event,
            seatsAvailable: Math.max(0, event.seatsAvailable - tickets),
          },
        },
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2 text-sm text-secondary">
        <Link to="/" className="hover:text-on-surface transition-colors">
          Events
        </Link>
        <span>/</span>
        <span className="text-on-surface font-medium truncate">{event.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-surface-container">
            <img
              src={getEventImage(event.category, event.id)}
              alt={event.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-on-tertiary-fixed/75 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center rounded-full bg-surface-container-lowest/95 px-3 py-1 text-xs font-semibold text-on-tertiary-fixed mb-2">
                  {event.category}
                </span>
                <h1 className="font-headline text-2xl sm:text-4xl font-bold text-on-primary">
                  {event.name}
                </h1>
              </div>
              <span className="rounded-md bg-on-tertiary-fixed/85 px-3 py-1 text-xs font-mono text-on-primary">
                {event.eventCode}
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-surface-variant p-6 space-y-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Event Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low">
                <span className="material-symbols-outlined text-primary-container">
                  location_on
                </span>
                <div>
                  <p className="text-xs font-semibold text-secondary">Venue</p>
                  <p className="font-medium text-on-surface">{event.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low">
                <span className="material-symbols-outlined text-primary-container">
                  calendar_today
                </span>
                <div>
                  <p className="text-xs font-semibold text-secondary">Date & Time (UTC)</p>
                  <p className="font-medium text-on-surface">
                    {formatUtcDateTime(event.startAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="bg-surface-container-lowest rounded-2xl border border-surface-variant p-6 shadow-sm space-y-5 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between border-b border-surface-variant pb-4">
            <div>
              <p className="text-xs font-semibold text-secondary">Ticket Price</p>
              <p className="font-headline text-3xl font-bold text-on-surface">
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                isSoldOut
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-secondary-container text-on-secondary-fixed'
              }`}
            >
              {isSoldOut ? 'Sold Out' : `${event.seatsAvailable} seats left`}
            </span>
          </div>

          {error && <Alert variant="error" message={error} />}

          {isAuthenticated ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="detail-tickets"
                  className="block text-sm font-semibold text-on-surface mb-1.5"
                >
                  Number of Tickets (1–{maxSelectable})
                </label>
                <input
                  id="detail-tickets"
                  type="number"
                  min={1}
                  max={maxSelectable}
                  value={tickets}
                  disabled={bookDisabled}
                  onChange={(e) => setTickets(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
                />
              </div>

              <div className="flex items-center justify-between text-sm py-2 border-t border-surface-variant">
                <span className="text-secondary">Total</span>
                <span className="font-headline text-lg font-bold text-on-surface">
                  {formatCurrency(event.ticketPrice * Math.max(1, tickets))}
                </span>
              </div>

              <button
                type="button"
                disabled={bookDisabled}
                onClick={handleBook}
                className="w-full min-h-[46px] rounded-lg bg-primary-container px-5 py-3 text-sm font-semibold text-on-primary hover:bg-primary disabled:bg-surface-container-highest disabled:text-secondary disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Confirming Booking...'
                  : isStarted
                    ? 'Event Started'
                    : isSoldOut
                      ? 'Sold Out'
                      : 'Confirm Booking'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-secondary">
                Sign in to your Vybrantix account to reserve seats for this event.
              </p>
              <Link
                to="/login"
                className="w-full min-h-[44px] inline-flex items-center justify-center rounded-lg bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary transition-colors"
              >
                Sign in to Book
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
