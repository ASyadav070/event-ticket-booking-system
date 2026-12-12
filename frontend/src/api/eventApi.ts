import { apiRequest } from './client';
import type {
  EventCategory,
  EventItem,
  PaginatedEventsResponse,
} from '../types';

export interface SearchEventsParams {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  startAtGte?: string;
  startAtLte?: string;
  priceGte?: string;
  priceLte?: string;
  page?: number;
  limit?: number;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventPayload {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startAt?: string;
  ticketPrice?: number;
}

export function listUpcomingEvents(
  page = 1,
  limit = 10,
): Promise<PaginatedEventsResponse> {
  return apiRequest<PaginatedEventsResponse>(
    `/events?page=${page}&limit=${limit}`,
  );
}

export function searchEvents(
  params: SearchEventsParams,
): Promise<PaginatedEventsResponse> {
  const query = new URLSearchParams();
  if (params.name?.trim()) query.set('name', params.name.trim());
  if (params.venue?.trim()) query.set('venue', params.venue.trim());
  if (params.category) query.set('category', params.category);
  if (params.startAtGte) query.set('startAtGte', params.startAtGte);
  if (params.startAtLte) query.set('startAtLte', params.startAtLte);
  if (params.priceGte !== undefined && params.priceGte !== '') {
    query.set('priceGte', params.priceGte);
  }
  if (params.priceLte !== undefined && params.priceLte !== '') {
    query.set('priceLte', params.priceLte);
  }
  query.set('page', String(params.page ?? 1));
  query.set('limit', String(params.limit ?? 10));

  return apiRequest<PaginatedEventsResponse>(`/events/search?${query.toString()}`);
}

export function createEvent(payload: CreateEventPayload): Promise<EventItem> {
  return apiRequest<EventItem>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(
  id: string,
  payload: UpdateEventPayload,
): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(id: string): Promise<void> {
  return apiRequest<void>(`/events/${id}`, {
    method: 'DELETE',
  });
}

export function addEventSeats(id: string, seats: number): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${id}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
}
