import { Link, useLocation } from 'react-router-dom';
import type { BookingItem, EventItem } from '../types';
import { formatCurrency, formatUtcDateTime } from '../utils/validation';

interface ConfirmationState {
  booking?: BookingItem;
  event?: EventItem;
}

export function BookingConfirmationPage() {
  const location = useLocation();
  const state = (location.state as ConfirmationState | null) ?? {};
  const { booking, event } = state;

  if (!booking) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-surface-variant bg-surface-container-lowest p-8 text-center space-y-4">
        <span className="material-symbols-outlined text-[40px] text-outline">
          confirmation_number
        </span>
        <h1 className="font-headline text-2xl font-bold text-on-surface">
          No recent booking found
        </h1>
        <p className="text-sm text-secondary">
          View your existing reservations in My Bookings or browse upcoming events.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/my-bookings"
            className="min-h-[42px] inline-flex items-center justify-center rounded-lg bg-primary-container px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary transition-colors"
          >
            Go to My Bookings
          </Link>
          <Link
            to="/"
            className="min-h-[42px] inline-flex items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest px-5 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
          >
            Browse Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-surface-container-lowest rounded-2xl border border-surface-variant p-6 sm:p-10 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]">
              check_circle
            </span>
          </div>
          <span className="inline-flex items-center rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-fixed">
            Booking Confirmed
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
            {event ? event.name : 'Your tickets are reserved'}
          </h1>
          <p className="text-sm text-secondary">
            Booking Reference:{' '}
            <span className="font-mono font-semibold text-on-surface">
              {booking.id}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-surface-container-low border border-surface-variant p-5 space-y-3 text-sm">
          {event && (
            <>
              <div className="flex justify-between gap-4">
                <span className="text-secondary">Venue</span>
                <span className="font-medium text-on-surface text-right">
                  {event.venue}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-secondary">Event Date (UTC)</span>
                <span className="font-medium text-on-surface text-right">
                  {formatUtcDateTime(event.startAt)}
                </span>
              </div>
            </>
          )}
          <div className="flex justify-between gap-4">
            <span className="text-secondary">Tickets</span>
            <span className="font-medium text-on-surface">
              {booking.ticketCount}
            </span>
          </div>
          <div className="flex justify-between gap-4 pt-3 border-t border-surface-variant">
            <span className="font-semibold text-on-surface">Total Paid</span>
            <span className="font-headline text-lg font-bold text-on-surface">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/my-bookings"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-lg bg-primary-container px-6 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary transition-colors"
          >
            View My Bookings
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest px-6 py-2.5 text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
          >
            Discover More Events
          </Link>
        </div>
      </div>
    </div>
  );
}
