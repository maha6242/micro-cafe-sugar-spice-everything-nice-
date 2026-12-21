import { Link } from 'react-router-dom';

const INSTAGRAM_URL =
  'https://www.instagram.com/brownieeeholiccc?utm_source=ig_web_button_share_sheet&hvrq=ZDNlZDc0MzIxNw==';

export default function Footer({ settings }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const phoneDigits = (settings?.whatsappNumber || '').replace(/\D/g, '');
  const waUrl = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
        'Hi! I have a question about Sugar, Spice & Everything Nice.'
      )}`
    : '';

  return (
    <footer className="bg-cocoa text-cream mt-12">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8 border-b border-white/15 pb-8">
          <div className="flex items-center gap-4">
            <img
              src="/logo.png"
              alt="Sugar Spice and Everything Nice"
              className="h-20 w-20 rounded-full object-cover border-2 border-blush/50 bg-cream"
            />
            <div>
              <p className="font-serif text-xl font-bold text-cream">
                Sugar, Spice &amp; Everything Nice
              </p>
              <p className="font-script text-blush text-lg">
                small batch hostel bakery
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-xs font-semibold uppercase tracking-widest">
            <Link to="/" className="hover:text-blush">Menu</Link>
            <Link to="/blog" className="hover:text-blush">Mail Club</Link>
            <Link to="/track" className="hover:text-blush">Track Order</Link>
            <Link to="/cart" className="hover:text-blush">Cart</Link>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-blush"
            >
              Instagram
            </a>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-blush"
              >
                WhatsApp
              </a>
            )}
            {settings?.whatsappChannelUrl && (
              <a
                href={settings.whatsappChannelUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-blush"
              >
                Live Alerts
              </a>
            )}
            <Link to="/admin/login" className="text-blush/70 hover:text-cream">
              Admin
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-rose-dark text-xs font-semibold tracking-wider transition-colors"
            >
              Instagram @brownieeeholiccc
            </a>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-1.5 rounded-full bg-emerald-700/85 hover:bg-emerald-600 text-xs font-semibold tracking-wider transition-colors"
              >
                Chat on WhatsApp
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="px-5 py-2 rounded-full border border-cream/60 text-xs font-semibold uppercase tracking-widest hover:bg-cream hover:text-cocoa transition-colors"
          >
            Back to Top &uarr;
          </button>
        </div>

        <p className="text-xs text-blush/70">
          &copy; {new Date().getFullYear()} Sugar, Spice &amp; Everything Nice
        </p>
      </div>
    </footer>
  );
}