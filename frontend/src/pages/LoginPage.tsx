import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../api/authApi';
import { ApiClientError } from '../api/client';
import { Alert } from '../components/common/Alert';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { loginSession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginUser({ email: email.trim(), password });
      loginSession(res.user, res.token);
      navigate('/');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col lg:flex-row">
      <aside className="relative w-full lg:w-1/2 min-h-[260px] lg:min-h-screen overflow-hidden flex flex-col justify-between p-6 md:p-12 bg-on-tertiary-fixed">
        <img
          alt="Live cultural concert at Vybrantix"
          className="absolute inset-0 w-full h-full object-cover"
          src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-on-tertiary-fixed/90 via-on-tertiary-fixed/40 to-on-tertiary-fixed/30" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-headline text-xl font-semibold text-on-primary tracking-tight"
          >
            Vybrantix
          </Link>
          <span className="px-3 py-1 rounded-full bg-secondary-fixed/90 text-on-tertiary-fixed text-[11px] font-medium tracking-wide">
            Curated Season
          </span>
        </div>

        <div className="relative z-10 max-w-lg mt-10 lg:mt-0">
          <blockquote className="font-headline text-xl md:text-2xl font-semibold text-on-primary leading-snug mb-3">
            “Great art is not just observed; it is shared in rooms where time slows down and strangers become a single audience.”
          </blockquote>
          <p className="text-sm text-inverse-on-surface/80">
            — Clara Vance, Artistic Director at Vybrantix
          </p>
        </div>
      </aside>

      <main className="w-full lg:w-1/2 bg-surface flex items-center justify-center p-6 md:p-12 lg:p-16">
        <div className="w-full max-w-md bg-surface-container-lowest border border-surface-variant rounded-xl p-8 md:p-10 shadow-sm">
          <div className="mb-8">
            <p className="text-xs font-semibold tracking-wide text-primary-container mb-2">
              Vybrantix
            </p>
            <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-tertiary-fixed tracking-tight mb-2">
              Welcome back
            </h1>
            <p className="text-sm text-secondary">
              Sign in to access your upcoming bookings, curated invitations, and saved seats.
            </p>
          </div>

          {error && (
            <div className="mb-5">
              <Alert variant="error" message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-on-tertiary-fixed mb-2"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-secondary/60 focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed focus:border-on-tertiary-fixed transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-on-tertiary-fixed mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] pl-4 pr-11 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-secondary/60 focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed focus:border-on-tertiary-fixed transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-secondary hover:text-on-tertiary-fixed transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-3 px-6 rounded-lg bg-primary-container hover:bg-primary disabled:opacity-60 text-on-primary text-sm font-semibold transition-all duration-200 active:scale-[0.98] mt-2 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-surface-variant text-center">
            <p className="text-sm text-secondary">
              New to Vybrantix?{' '}
              <Link
                to="/register"
                className="font-semibold text-on-tertiary-fixed hover:text-primary-container transition-colors ml-1"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
