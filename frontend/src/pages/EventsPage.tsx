import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiClientError } from '../api/client';
import { listUpcomingEvents, searchEvents } from '../api/eventApi';
import { Alert } from '../components/common/Alert';
import { EventCard } from '../components/events/EventCard';
import type { EventCategory, EventItem } from '../types';

const PAGE_LIMIT = 9;

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<EventCategory | ''>('');
  const [startAtGte, setStartAtGte] = useState('');
  const [startAtLte, setStartAtLte] = useState('');
  const [priceGte, setPriceGte] = useState('');
  const [priceLte, setPriceLte] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const fetchEvents = useCallback(
    async (targetPage: number, searching: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = searching
          ? await searchEvents({
              name,
              venue,
              category,
              startAtGte: startAtGte ? new Date(startAtGte).toISOString() : undefined,
              startAtLte: startAtLte ? new Date(startAtLte).toISOString() : undefined,
              priceGte,
              priceLte,
              page: targetPage,
              limit: PAGE_LIMIT,
            })
          : await listUpcomingEvents(targetPage, PAGE_LIMIT);

        setEvents(res.events);
        setTotal(res.total);
        setPage(res.page);
      } catch (err) {
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError('Failed to load events.');
        }
      } finally {
        setLoading(false);
      }
    },
    [name, venue, category, startAtGte, startAtLte, priceGte, priceLte],
  );

  useEffect(() => {
    void fetchEvents(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    void fetchEvents(1, true);
  };

  const handleReset = () => {
    setName('');
    setVenue('');
    setCategory('');
    setStartAtGte('');
    setStartAtLte('');
    setPriceGte('');
    setPriceLte('');
    setIsSearching(false);
    setLoading(true);
    setError(null);
    listUpcomingEvents(1, PAGE_LIMIT)
      .then((res) => {
        setEvents(res.events);
        setTotal(res.total);
        setPage(res.page);
      })
      .catch(() => setError('Failed to load events.'))
      .finally(() => setLoading(false));
  };

  const handleBooked = (eventId: string, ticketsBooked: number) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - ticketsBooked) }
          : ev,
      ),
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
        <p className="text-sm text-slate-600">
          Browse and search upcoming concerts, conferences, sports, and theatre events.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="search-name" className="block text-xs font-medium text-slate-700 mb-1">
              Event Name
            </label>
            <input
              id="search-name"
              type="text"
              placeholder="e.g. Summer Concert"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="search-venue" className="block text-xs font-medium text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="search-venue"
              type="text"
              placeholder="e.g. Arena"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="search-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory | '')}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
            >
              <option value="">All Categories</option>
              <option value="CONCERT">CONCERT</option>
              <option value="CONFERENCE">CONFERENCE</option>
              <option value="SPORTS">SPORTS</option>
              <option value="THEATRE">THEATRE</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="search-price-min" className="block text-xs font-medium text-slate-700 mb-1">
                Min Price
              </label>
              <input
                id="search-price-min"
                type="number"
                min={0}
                step="0.01"
                value={priceGte}
                onChange={(e) => setPriceGte(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="search-price-max" className="block text-xs font-medium text-slate-700 mb-1">
                Max Price
              </label>
              <input
                id="search-price-max"
                type="number"
                min={0}
                step="0.01"
                value={priceLte}
                onChange={(e) => setPriceLte(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-3">
            <div>
              <label htmlFor="search-date-from" className="block text-xs font-medium text-slate-700 mb-1">
                From Date
              </label>
              <input
                id="search-date-from"
                type="datetime-local"
                value={startAtGte}
                onChange={(e) => setStartAtGte(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="search-date-to" className="block text-xs font-medium text-slate-700 mb-1">
                To Date
              </label>
              <input
                id="search-date-to"
                type="datetime-local"
                value={startAtLte}
                onChange={(e) => setStartAtLte(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>
      </form>

      {error && <Alert variant="error" message={error} />}

      {loading ? (
        <p className="text-sm text-slate-600 py-8 text-center">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          No events found matching your criteria.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBooked={handleBooked} />
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-600">
              Page {page} of {totalPages} ({total} total events)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void fetchEvents(page - 1, isSearching)}
                className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void fetchEvents(page + 1, isSearching)}
                className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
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
