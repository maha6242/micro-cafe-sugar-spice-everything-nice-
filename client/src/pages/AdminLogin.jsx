import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/auth/me')
      .then(() => navigate('/admin', { replace: true }))
      .catch(() => setChecking(false));
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password }
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center text-burgundy">
        Checking session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-blush shadow-sm p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-rose">
          Sugar, Spice &amp; Everything Nice
        </p>
        <h1 className="text-2xl font-bold text-burgundy mt-1">Admin Login</h1>
        <p className="text-sm text-burgundy/75 mt-1">
          Sign in to manage cafe status, orders, and inventory.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-blush/50 border border-rose/40 text-sm text-burgundy">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-burgundy mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@sugarspice.com"
              className="w-full rounded-lg border border-blush px-3 py-2 text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-burgundy mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-blush px-3 py-2 text-burgundy focus:outline-none focus:border-rose"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-rose-dark hover:bg-burgundy text-white font-medium py-2.5 rounded-lg disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link to="/" className="text-sm text-rose hover:underline">
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}