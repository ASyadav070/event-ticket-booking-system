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
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-on-tertiary-fixed text-on-primary p-6 sm:p-10">
        <div className="absolute inset-0 bg-gradient-to-r from-on-tertiary-fixed via-on-tertiary-fixed/95 to-on-tertiary-fixed/75" />
        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center rounded-full bg-secondary-fixed/90 px-3 py-1 text-[11px] font-semibold text-on-tertiary-fixed">
            Curated Live Experiences
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold tracking-tight">
            Upcoming Events
          </h1>
          <p className="text-sm sm:text-base text-tertiary-fixed">
            Browse concerts, conferences, theatre, and sporting events—and reserve your seats in seconds.
          </p>
        </div>
      </section>

      <section
        aria-label="Search and filter events"
        className="bg-surface-container-lowest rounded-xl border border-surface-variant p-5 shadow-sm"
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="search-name"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Event Name
              </label>
              <input
                id="search-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Search by title..."
                className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
              />
            </div>

            <div>
              <label
                htmlFor="search-venue"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Venue
              </label>
              <input
                id="search-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="City or hall..."
                className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
              />
            </div>

            <div>
              <label
                htmlFor="search-category"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Category
              </label>
              <select
                id="search-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory | '')}
                className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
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
                <label
                  htmlFor="search-price-gte"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Min Price
                </label>
                <input
                  id="search-price-gte"
                  type="number"
                  min={0}
                  step="0.01"
                  value={priceGte}
                  onChange={(e) => setPriceGte(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
                />
              </div>
              <div>
                <label
                  htmlFor="search-price-lte"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Max Price
                </label>
                <input
                  id="search-price-lte"
                  type="number"
                  min={0}
                  step="0.01"
                  value={priceLte}
                  onChange={(e) => setPriceLte(e.target.value)}
                  placeholder="500"
                  className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label
                htmlFor="search-start-gte"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                From Date
              </label>
              <input
                id="search-start-gte"
                type="datetime-local"
                value={startAtGte}
                onChange={(e) => setStartAtGte(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
              />
            </div>

            <div>
              <label
                htmlFor="search-start-lte"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                To Date
              </label>
              <input
                id="search-start-lte"
                type="datetime-local"
                value={startAtLte}
                onChange={(e) => setStartAtLte(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3 justify-end">
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors cursor-pointer"
              >
                Search Events
              </button>
            </div>
          </div>
        </form>
      </section>

      {error && <Alert variant="error" message={error} />}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-xl bg-surface-container-low border border-surface-variant animate-pulse"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-surface-variant bg-surface-container-lowest p-10 text-center space-y-2">
          <span className="material-symbols-outlined text-[36px] text-outline">
            event_busy
          </span>
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            No events found
          </h2>
          <p className="text-sm text-secondary">
            Try adjusting your search filters or reset to view all upcoming events.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBooked={handleBooked} />
            ))}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-surface-variant">
            <p className="text-sm text-secondary">
              Page <span className="font-semibold text-on-surface">{page}</span> of{' '}
              <span className="font-semibold text-on-surface">{totalPages}</span> ({total}{' '}
              events)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void fetchEvents(page - 1, isSearching)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void fetchEvents(page + 1, isSearching)}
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
