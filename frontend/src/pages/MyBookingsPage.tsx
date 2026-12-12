import { useCallback, useEffect, useState } from 'react';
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
    setLoading(true);
    setError(null);
    try {
      const res = await getMyBookings(targetPage, PAGE_LIMIT);
      setBookings(res.bookings);
      setPage(res.page);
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
        setError('Failed to cancel booking.');
      }
    } finally {
      setCancellingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
        <p className="text-sm text-slate-600">
          View your ticket reservations and cancel confirmed bookings before the event starts.
        </p>
      </div>

      {error && <Alert variant="error" message={error} />}
      {actionMessage && <Alert variant="success" message={actionMessage} />}

      {loading ? (
        <p className="text-sm text-slate-600 py-8 text-center">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          You have no bookings yet.
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                        }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs font-mono text-slate-500">
                      Event ID: {booking.eventId}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {booking.ticketCount} ticket(s) — Total:{' '}
                    {formatCurrency(booking.totalPrice)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Booked at: {formatUtcDateTime(booking.bookedAt)}
                  </p>
                </div>

                {booking.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => void handleCancel(booking.id)}
                    className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-600">
              Page {page} of {totalPages} ({total} total bookings)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void loadBookings(page - 1)}
                className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void loadBookings(page + 1)}
                className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-50 cursor-pointer"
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
