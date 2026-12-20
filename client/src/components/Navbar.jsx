import { Link, NavLink } from 'react-router-dom';

export default function Navbar({ settings, settingsError, cartCount = 0 }) {
  const linkStyle = ({ isActive }) =>
    isActive
      ? 'px-3 py-1.5 rounded-lg bg-burgundy text-cream text-sm font-medium'
      : 'px-3 py-1.5 rounded-lg text-burgundy text-sm font-medium hover:bg-blush';

  return (
    <header className="sticky top-0 z-10 bg-cream border-b border-blush">
      <div className="bg-blush text-burgundy text-sm px-4 py-2 text-center">
        {settingsError && <span>{settingsError}</span>}
        {!settingsError && !settings && <span>Checking cafe status...</span>}
        {settings && (
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                settings.isOpen ? 'bg-emerald-600' : 'bg-rose-dark'
              }`}
            />
            <span className="font-semibold">
              {settings.isOpen ? 'Open now' : 'Currently closed'}
            </span>
            {settings.statusNote && (
              <>
                <span className="opacity-50">|</span>
                <span>{settings.statusNote}</span>
              </>
            )}
            {!settings.isOpen && settings.nextOpenAt && (
              <>
                <span className="opacity-50">|</span>
                <span>Next open {settings.nextOpenAt}</span>
              </>
            )}
          </div>
        )}
      </div>

      <nav className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="text-lg font-bold text-burgundy">
          Sugar, Spice &amp; Everything Nice
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <NavLink to="/" end className={linkStyle}>
            Menu
          </NavLink>
          <NavLink to="/track" className={linkStyle}>
            Track Order
          </NavLink>
          <NavLink to="/blog" className={linkStyle}>
            Blog
          </NavLink>
          <NavLink
            to="/cart"
            className="px-3 py-1.5 rounded-lg bg-rose-dark text-white text-sm font-medium inline-flex items-center gap-1.5"
          >
            <span>Cart</span>
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-cream text-burgundy text-xs font-bold">
              {cartCount}
            </span>
          </NavLink>
        </div>
      </nav>
    </header>
  );
}