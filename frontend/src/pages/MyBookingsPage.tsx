import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../api/bookingApi';
import { ApiClientError } from '../api/client';
import { Alert } from '../components/common/Alert';
import type { BookingItem } from '../types';
import { formatCurrency, formatUtcDateTime } from '../utils/validation';

const PAGE_LIMIT = 10;

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async (targetPage: number) => {
    if (targetPage < 1) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getMyBookings(targetPage, PAGE_LIMIT);
      setBookings(res.bookings);
      setPage(targetPage);
      setTotal(res.total);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to load your bookings.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings(1);
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    setError(null);
    setActionMessage(null);
    setCancellingId(bookingId);
    try {
      const res = await cancelBooking(bookingId);
      setActionMessage(
        `Booking cancelled. ${res.seatsRestored} seat(s) restored.`,
      );
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, status: 'CANCELLED' } : b,
        ),
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Failed to cancel booking. Please try again.');
      }
    } finally {
      setCancellingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-surface-variant pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary-container mb-1">
            Reservations
          </p>
          <h1 className="font-headline text-3xl font-bold text-on-surface tracking-tight">
            My Bookings
          </h1>
          <p className="text-sm text-secondary mt-1">
            Manage your confirmed tickets and view your booking history.
          </p>
        </div>
        <Link
          to="/"
          className="min-h-[42px] inline-flex items-center justify-center rounded-lg bg-on-tertiary-fixed px-4 py-2 text-sm font-semibold text-on-primary hover:bg-on-tertiary-fixed-variant transition-colors"
        >
          Browse Events
        </Link>
      </div>

      {error && <Alert variant="error" message={error} />}
      {actionMessage && <Alert variant="success" message={actionMessage} />}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-xl bg-surface-container-low border border-surface-variant animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-surface-variant bg-surface-container-lowest p-10 text-center space-y-3">
          <span className="material-symbols-outlined text-[40px] text-outline">
            confirmation_number
          </span>
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            No bookings yet
          </h2>
          <p className="text-sm text-secondary">
            Explore upcoming events and reserve your first seats.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary transition-colors mt-2"
          >
            Discover Events
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const isCancelled = booking.status === 'CANCELLED';
              return (
                <article
                  key={booking.id}
                  className="bg-surface-container-lowest rounded-xl border border-surface-variant p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isCancelled
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="text-xs font-mono text-secondary">
                        Ref: {booking.id}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-on-surface">
                      Event ID:{' '}
                      <span className="font-mono text-on-surface-variant">
                        {booking.eventId}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-secondary">
                      <span>
                        Tickets:{' '}
                        <strong className="text-on-surface">
                          {booking.ticketCount}
                        </strong>
                      </span>
                      <span>
                        Total:{' '}
                        <strong className="text-on-surface">
                          {formatCurrency(booking.totalPrice)}
                        </strong>
                      </span>
                      <span>Booked: {formatUtcDateTime(booking.bookedAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => void handleCancel(booking.id)}
                        className="min-h-[40px] px-4 py-2 rounded-lg border border-error text-error text-sm font-semibold hover:bg-error-container/50 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {cancellingId === booking.id
                          ? 'Cancelling...'
                          : 'Cancel'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-surface-variant">
            <p className="text-sm text-secondary">
              Page <span className="font-semibold text-on-surface">{page}</span> of{' '}
              <span className="font-semibold text-on-surface">{totalPages}</span> ({total}{' '}
              bookings)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void loadBookings(page - 1)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void loadBookings(page + 1)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
