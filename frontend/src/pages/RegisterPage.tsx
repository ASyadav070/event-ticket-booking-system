import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/authApi';
import { ApiClientError } from '../api/client';
import { Alert } from '../components/common/Alert';
import { isValidPasswordComplexity } from '../utils/validation';

export function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!isValidPasswordComplexity(password)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      );
      return;
    }

    if (confirmPassword && password !== confirmPassword) {
      setError('Passwords do not match. Please try again.');
      return;
    }

    setSubmitting(true);
    try {
      await registerUser({ email: email.trim(), password });
      setSuccess('Account created! Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 1000);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen flex flex-col lg:flex-row">
      <div className="relative lg:w-1/2 min-h-[260px] lg:min-h-screen bg-on-tertiary-fixed overflow-hidden flex flex-col justify-between p-6 md:p-12">
        <img
          alt="Contemporary theatre and cultural hall"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
          src="https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1400&q=80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-on-tertiary-fixed/90 via-on-tertiary-fixed/30 to-on-tertiary-fixed/40" />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            className="font-headline text-xl font-semibold text-on-primary tracking-tight"
          >
            Vybrantix
          </Link>
        </div>

        <div className="relative z-10 max-w-md mt-auto pt-10">
          <span className="inline-block px-3 py-1 rounded-full bg-secondary-container text-on-tertiary-fixed text-[11px] font-medium mb-4">
            Curated Cultural Access
          </span>
          <h2 className="font-headline text-2xl font-semibold text-on-primary mb-2">
            Where architecture, sound, and conversation converge.
          </h2>
          <p className="text-sm text-tertiary-fixed">
            Join a community of culturally curious attendees for priority seating, private previews, and effortless ticketing.
          </p>
        </div>
      </div>

      <main className="lg:w-1/2 flex-1 flex items-center justify-center px-6 py-12 md:px-12 lg:px-16 bg-surface">
        <div className="w-full max-w-md bg-surface-container-lowest border border-surface-variant rounded-xl p-8 md:p-10 shadow-sm">
          <div className="mb-8">
            <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface tracking-tight mb-2">
              Create your account
            </h1>
            <p className="text-sm text-on-surface-variant">
              Enter your details to reserve seats and manage your upcoming bookings.
            </p>
          </div>

          {error && (
            <div className="mb-5">
              <Alert variant="error" message={error} />
            </div>
          )}
          {success && (
            <div className="mb-5">
              <Alert variant="success" message={success} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-on-surface mb-1.5"
              >
                Email
              </label>
              <input
                id="register-email"
                type="email"
                required
                autoComplete="email"
                placeholder="elena@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed focus:border-on-tertiary-fixed transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-semibold text-on-surface mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed focus:border-on-tertiary-fixed transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-on-surface-variant">
                Minimum 8 characters with mixed case, a number, and a symbol.
              </p>
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-semibold text-on-surface mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="register-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-on-tertiary-fixed focus:border-on-tertiary-fixed transition-colors"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] py-3 px-6 bg-primary-container hover:bg-primary disabled:opacity-60 text-on-primary text-sm font-semibold rounded-lg transition-colors duration-200 active:scale-[0.98] cursor-pointer"
              >
                {submitting ? 'Creating account...' : 'Register'}
              </button>
            </div>
          </form>

          <p className="mt-8 text-center text-sm text-on-surface-variant">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-primary hover:text-on-primary-container ml-1 transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
