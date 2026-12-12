import { apiRequest } from './client';
import type {
  BookingItem,
  CancelBookingResponse,
  PaginatedBookingsResponse,
} from '../types';

export interface BookTicketsResponse {
  booking: BookingItem;
}

export function bookTickets(
  eventId: string,
  tickets: number,
): Promise<BookTicketsResponse> {
  return apiRequest<BookTicketsResponse>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export function getMyBookings(
  page = 1,
  limit = 10,
): Promise<PaginatedBookingsResponse> {
  return apiRequest<PaginatedBookingsResponse>(
    `/bookings/me?page=${page}&limit=${limit}`,
  );
}

export function cancelBooking(bookingId: string): Promise<CancelBookingResponse> {
  return apiRequest<CancelBookingResponse>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
