import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-on-tertiary-fixed text-on-primary'
        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
    }`;

  return (
    <header className="bg-surface/90 backdrop-blur-md border-b border-surface-variant sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          <Link
            to="/"
            className="font-headline text-xl font-bold tracking-tight text-on-tertiary-fixed flex items-center gap-2"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-primary-container inline-block" />
            Vybrantix
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[24px]">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-2"
          >
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>

            {isAuthenticated && (
              <NavLink to="/my-bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}

            {isAuthenticated ? (
              <div className="flex items-center gap-3 ml-3 pl-3 border-l border-surface-variant">
                <span className="text-xs text-secondary hidden lg:inline">
                  {user?.email} ({user?.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-on-surface bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 ml-3">
                <NavLink to="/login" className={navLinkClass}>
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-container text-on-primary hover:bg-primary transition-colors"
                >
                  Register
                </NavLink>
              </div>
            )}
          </nav>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden py-4 border-t border-surface-variant flex flex-col gap-2"
          >
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Events
            </NavLink>

            {isAuthenticated && (
              <NavLink
                to="/my-bookings"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Admin
              </NavLink>
            )}

            {isAuthenticated ? (
              <div className="pt-3 mt-2 border-t border-surface-variant flex items-center justify-between gap-3">
                <span className="text-xs text-secondary truncate">
                  {user?.email} ({user?.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-on-surface bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="pt-3 mt-2 border-t border-surface-variant flex flex-col gap-2">
                <NavLink
                  to="/login"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-primary-container text-on-primary hover:bg-primary text-center transition-colors"
                >
                  Register
                </NavLink>
              </div>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
