import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookTickets } from '../../api/bookingApi';
import { ApiClientError } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import type { EventItem } from '../../types';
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
    <article className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-500">
            {event.eventCode}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-slate-900">{event.name}</h2>
        <p className="text-sm text-slate-600">{event.venue}</p>
        <p className="text-xs text-slate-500">
          Starts: {formatUtcDateTime(event.startAt)}
        </p>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
          <span className="font-semibold text-slate-900">
            {formatCurrency(event.ticketPrice)} / ticket
          </span>
          <span
            className={`font-medium ${
              isSoldOut ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {isSoldOut ? 'Sold Out' : `${event.seatsAvailable} seats left`}
          </span>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100">
        {isAuthenticated ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`tickets-${event.id}`}
                className="text-xs font-medium text-slate-700"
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
                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-900 disabled:bg-slate-100"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Total:</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(event.ticketPrice * (Number.isFinite(tickets) ? tickets : 0))}
              </span>
            </div>

            <button
              type="button"
              disabled={bookDisabled}
              onClick={handleBook}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting
                ? 'Booking...'
                : isStarted
                  ? 'Event Started'
                  : isSoldOut
                    ? 'Sold Out'
                    : 'Book'}
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="block w-full text-center rounded-lg border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors"
          >
            Login to Book
          </Link>
        )}

        {error && (
          <p role="alert" className="text-xs text-red-600 font-medium">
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
