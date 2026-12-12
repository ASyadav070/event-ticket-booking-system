export type Role = 'USER' | 'ADMIN';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface PaginatedEventsResponse {
  events: EventItem[];
  page: number;
  limit: number;
  total: number;
}

export interface BookingItem {
  id: string;
  userId?: string;
  eventId: string;
  ticketCount: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
}

export interface PaginatedBookingsResponse {
  bookings: BookingItem[];
  page: number;
  limit: number;
  total: number;
}

export interface CancelBookingResponse {
  booking: {
    id: string;
    status: 'CANCELLED';
    ticketCount: number;
    seatsRestored: number;
  };
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
