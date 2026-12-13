import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookTickets } from '../../api/bookingApi';
import { ApiClientError } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import type { EventItem } from '../../types';
import { getEventImage } from '../../utils/eventImages';
import { formatCurrency, formatUtcDateTime } from '../../utils/validation';

interface EventCardProps {
  event: EventItem;
  onBooked: (eventId: string, ticketsBooked: number) => void;
}

export function EventCard({ event, onBooked }: EventCardProps) {
  const { isAuthenticated } = useAuth();
  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isStarted = new Date(event.startAt).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const maxSelectable = Math.min(10, Math.max(1, event.seatsAvailable));
  const bookDisabled = isStarted || isSoldOut || submitting;

  const handleBook = async () => {
    setError(null);
    setSuccess(null);

    if (!Number.isInteger(tickets) || tickets < 1 || tickets > 10) {
      setError('Please select between 1 and 10 tickets.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookTickets(event.id, tickets);
      setSuccess(
        `Booked ${res.booking.ticketCount} ticket(s) for ${formatCurrency(res.booking.totalPrice)}.`,
      );
      onBooked(event.id, tickets);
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
    <article className="group bg-surface-container-lowest rounded-xl border border-surface-variant overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between">
      <div>
        <Link
          to={`/events/${event.id}`}
          state={{ event }}
          className="block relative aspect-[16/10] overflow-hidden bg-surface-container"
        >
          <img
            src={getEventImage(event.category, event.id)}
            alt={event.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-on-tertiary-fixed/50 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-surface-container-lowest/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold tracking-wide text-on-tertiary-fixed">
              {event.category}
            </span>
          </div>
          <span className="absolute top-3 right-3 rounded-md bg-on-tertiary-fixed/80 backdrop-blur-sm px-2 py-0.5 text-[11px] font-mono text-on-primary">
            {event.eventCode}
          </span>
        </Link>

        <div className="p-5 space-y-2.5">
          <Link
            to={`/events/${event.id}`}
            state={{ event }}
            className="block font-headline text-lg font-semibold text-on-surface hover:text-primary transition-colors line-clamp-1"
          >
            {event.name}
          </Link>

          <div className="flex items-center gap-1.5 text-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-outline">
              location_on
            </span>
            <span className="truncate">{event.venue}</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-secondary">
            <span className="material-symbols-outlined text-[15px] text-outline">
              calendar_today
            </span>
            <span>Starts: {formatUtcDateTime(event.startAt)}</span>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-surface-variant text-sm">
            <span className="font-semibold text-on-surface">
              {formatCurrency(event.ticketPrice)}{' '}
              <span className="text-xs font-normal text-secondary">/ ticket</span>
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                isSoldOut
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-secondary-container text-on-secondary-fixed'
              }`}
            >
              {isSoldOut ? 'Sold Out' : `${event.seatsAvailable} seats left`}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-surface-variant/60 space-y-2.5 bg-surface-container-low/40">
        {isAuthenticated ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`tickets-${event.id}`}
                className="text-xs font-medium text-on-surface-variant"
              >
                Tickets (1–{maxSelectable})
              </label>
              <input
                id={`tickets-${event.id}`}
                type="number"
                min={1}
                max={maxSelectable}
                value={tickets}
                disabled={bookDisabled}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="w-20 min-h-[36px] rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={bookDisabled}
                onClick={handleBook}
                className="flex-1 min-h-[40px] rounded-lg bg-primary-container px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary disabled:bg-surface-container-highest disabled:text-secondary disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Booking...'
                  : isStarted
                    ? 'Event Started'
                    : isSoldOut
                      ? 'Sold Out'
                      : 'Book Tickets'}
              </button>
              <Link
                to={`/events/${event.id}`}
                state={{ event }}
                className="min-h-[40px] inline-flex items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-on-tertiary-fixed hover:bg-surface-container transition-colors"
              >
                Details
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to={`/events/${event.id}`}
              state={{ event }}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center rounded-lg bg-on-tertiary-fixed px-4 py-2 text-sm font-semibold text-on-primary hover:bg-on-tertiary-fixed-variant transition-colors"
            >
              View Details
            </Link>
            <Link
              to="/login"
              className="min-h-[40px] inline-flex items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors"
            >
              Sign in
            </Link>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs text-error font-medium">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="text-xs text-emerald-700 font-medium">
            {success}
          </p>
        )}
      </div>
    </article>
  );
}
