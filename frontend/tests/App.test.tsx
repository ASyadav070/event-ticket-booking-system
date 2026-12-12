import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../src/contexts/AuthContext';
import { AppRoutes } from '../src/App';
import { EventCard } from '../src/components/events/EventCard';
import * as eventApi from '../src/api/eventApi';
import * as bookingApi from '../src/api/bookingApi';
import * as authApi from '../src/api/authApi';

function makeJwt(role: 'USER' | 'ADMIN'): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: '11111111-1111-1111-1111-111111111111',
      email: role === 'ADMIN' ? 'admin@example.com' : 'user@example.com',
      role,
      exp: Math.floor(Date.now() / 1000) + 900,
    }),
  );
  return `${header}.${payload}.sig`;
}

describe('Frontend Application Tests (FE-01..FE-09, EC-13..EC-15, EC-20)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('disables Book button when event is sold out (EC-13) or already started (EC-14)', () => {
    localStorage.setItem('etbs_auth_token', makeJwt('USER'));

    const futureIso = new Date(Date.now() + 86400_000).toISOString();
    const pastIso = new Date(Date.now() - 86400_000).toISOString();

    render(
      <MemoryRouter>
        <AuthProvider>
          <EventCard
            event={{
              id: 'e1',
              eventCode: 'SOLD-OUT',
              name: 'Sold Out Show',
              venue: 'Arena',
              category: 'CONCERT',
              startAt: futureIso,
              ticketPrice: 50,
              seatsAvailable: 0,
            }}
            onBooked={vi.fn()}
          />
          <EventCard
            event={{
              id: 'e2',
              eventCode: 'PAST-SHOW',
              name: 'Started Show',
              venue: 'Arena',
              category: 'CONCERT',
              startAt: pastIso,
              ticketPrice: 50,
              seatsAvailable: 20,
            }}
            onBooked={vi.fn()}
          />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Event Started' })).toBeDisabled();
  });

  it('hides Admin nav link for USER and shows it for ADMIN (FE-08)', async () => {
    vi.spyOn(eventApi, 'listUpcomingEvents').mockResolvedValue({
      events: [],
      page: 1,
      limit: 9,
      total: 0,
    });

    localStorage.setItem('etbs_auth_token', makeJwt('USER'));
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    });
    unmount();

    localStorage.setItem('etbs_auth_token', makeJwt('ADMIN'));
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument();
    });
  });

  it('shows Cancel button only for CONFIRMED bookings and refreshes on cancel (EC-15)', async () => {
    localStorage.setItem('etbs_auth_token', makeJwt('USER'));
    const getSpy = vi.spyOn(bookingApi, 'getMyBookings').mockResolvedValue({
      bookings: [
        {
          id: 'b1',
          eventId: 'e1',
          ticketCount: 2,
          totalPrice: 100,
          status: 'CONFIRMED',
          bookedAt: new Date().toISOString(),
        },
        {
          id: 'b2',
          eventId: 'e2',
          ticketCount: 1,
          totalPrice: 50,
          status: 'CANCELLED',
          bookedAt: new Date().toISOString(),
        },
      ],
      page: 1,
      limit: 10,
      total: 2,
    });
    const cancelSpy = vi.spyOn(bookingApi, 'cancelBooking').mockResolvedValue({
      booking: {
        id: 'b1',
        status: 'CANCELLED',
        ticketCount: 2,
        seatsRestored: 2,
      },
    });

    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    const cancelButtons = await screen.findAllByRole('button', { name: 'Cancel' });
    expect(cancelButtons).toHaveLength(1);

    await userEvent.click(cancelButtons[0]);
    expect(cancelSpy).toHaveBeenCalledWith('b1');
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('validates password complexity on RegisterPage and submits valid login', async () => {
    const loginSpy = vi.spyOn(authApi, 'loginUser').mockResolvedValue({
      user: { id: 'u1', email: 'user@example.com', role: 'USER' },
      token: makeJwt('USER'),
    });
    vi.spyOn(eventApi, 'listUpcomingEvents').mockResolvedValue({
      events: [],
      page: 1,
      limit: 9,
      total: 0,
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'weak');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(
      screen.getByText(/at least 8 characters and include uppercase/i),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }));
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'ValidPass1!');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(loginSpy).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'ValidPass1!',
    });
  });
});
