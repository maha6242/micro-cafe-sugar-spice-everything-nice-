import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';

export default function AdminLayout() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    apiRequest('/api/auth/me')
      .then((data) => {
        setAdmin(data.admin);
        setLoading(false);
      })
      .catch(() => {
        navigate('/admin/login', { replace: true });
      });
  }, [navigate]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center text-burgundy">
        Loading admin panel...
      </div>
    );
  }

  const navLinkClass = ({ isActive }) =>
    isActive
      ? 'block px-4 py-2.5 rounded-xl bg-rose-dark text-white text-sm font-medium'
      : 'block px-4 py-2.5 rounded-xl text-cream/85 hover:bg-white/10 text-sm font-medium';

  return (
    <div className="min-h-screen bg-cream flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-burgundy text-cream p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="pb-5 border-b border-white/15">
            <p className="text-xs uppercase tracking-wide text-blush">Admin Panel</p>
            <h1 className="text-lg font-bold mt-1 leading-snug">
              Sugar, Spice &amp; Everything Nice
            </h1>
            {admin?.email && (
              <p className="text-xs text-blush/80 mt-1 truncate">{admin.email}</p>
            )}
          </div>

          <nav className="mt-5 flex md:flex-col gap-2 overflow-x-auto">
            <NavLink to="/admin" end className={navLinkClass}>
              Overview
            </NavLink>
            <NavLink to="/admin/orders" className={navLinkClass}>
              Orders
            </NavLink>
            <NavLink to="/admin/inventory" className={navLinkClass}>
              Inventory &amp; Batches
            </NavLink>
            <NavLink to="/admin/blog" className={navLinkClass}>
              Mail Club
            </NavLink>
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-white/15 flex md:flex-col gap-2">
          <Link
            to="/"
            className="block text-center px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-cream text-sm font-medium"
          >
            View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full px-4 py-2 rounded-xl bg-blush text-burgundy hover:bg-white text-sm font-semibold disabled:opacity-60"
          >
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
        <Outlet context={{ admin }} />
      </main>
    </div>
  );
}