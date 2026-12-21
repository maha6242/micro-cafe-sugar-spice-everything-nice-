import { Link, NavLink } from 'react-router-dom';

export default function Navbar({ settings, settingsError, cartCount = 0 }) {
  const linkStyle = ({ isActive }) =>
    isActive
      ? 'px-3.5 py-1.5 rounded-full bg-burgundy text-cream text-sm font-medium'
      : 'px-3.5 py-1.5 rounded-full text-burgundy text-sm font-medium hover:bg-blush/70 transition-colors';

  return (
    <header className="sticky top-0 z-20 bg-cream/95 backdrop-blur-sm border-b border-blush">
      <div className="bg-blush text-burgundy text-xs sm:text-sm px-4 py-2 text-center scallop-bottom">
        {settingsError && <span>{settingsError}</span>}
        {!settingsError && !settings && <span>Checking cafe status...</span>}
        {settings && (
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                settings.isOpen ? 'bg-emerald-600' : 'bg-rose-dark'
              }`}
            />
            <span className="font-semibold tracking-wide uppercase text-xs">
              {settings.isOpen ? 'Open Now' : 'Currently Closed'}
            </span>
            {settings.statusNote && (
              <>
                <span className="opacity-40">|</span>
                <span>{settings.statusNote}</span>
              </>
            )}
            {!settings.isOpen && settings.nextOpenAt && (
              <>
                <span className="opacity-40">|</span>
                <span>Next open {settings.nextOpenAt}</span>
              </>
            )}
          </div>
        )}
      </div>

      <nav className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/logo.png"
            alt="Sugar Spice and Everything Nice logo"
            className="h-12 w-12 rounded-full object-cover border-2 border-blush bg-white shadow-sm"
          />
          <div>
            <span className="block font-serif text-lg sm:text-xl font-bold text-burgundy leading-tight">
              Sugar, Spice &amp; Everything Nice
            </span>
            <span className="block font-script text-rose text-base leading-none">
              small batch hostel bakery
            </span>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <NavLink to="/" end className={linkStyle}>
            Menu
          </NavLink>
          <NavLink to="/track" className={linkStyle}>
            Track Order
          </NavLink>
          <NavLink to="/blog" className={linkStyle}>
            Mail Club
          </NavLink>
          <NavLink
            to="/cart"
            className="px-4 py-1.5 rounded-full bg-rose-dark hover:bg-burgundy text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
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