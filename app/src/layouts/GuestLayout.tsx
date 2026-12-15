import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight, Phone, Mail, MapPin } from 'lucide-react';
import { usePublicData } from '../contexts/PublicDataContext';

export function GuestLayout() {
  const { settings } = usePublicData();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Rooms & Suites', to: '/rooms' },
    { label: 'Properties', to: '/#properties' },
    { label: 'My Bookings', to: '/my-bookings' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#181614]">
      <header
        className={`no-print z-40 transition-colors ${
          isHome
            ? 'absolute top-0 inset-x-0 bg-gradient-to-b from-[#141210]/70 via-[#141210]/30 to-transparent text-white'
            : 'sticky top-0 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E6E0D6] text-[#181614]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <img
              src="/images/codewax-mark.svg"
              alt={settings.brand_name}
              className="h-9 w-9 rounded-lg shadow-sm shrink-0"
            />
            <div className="leading-tight">
              <div className={`font-display text-lg font-medium tracking-tight ${isHome ? 'text-white' : 'text-[#181614]'}`}>
                {settings.hotel_name}
              </div>
              <div className={`text-[10px] uppercase tracking-[0.2em] ${isHome ? 'text-white/75' : 'text-[#8C847A]'}`}>
                by {settings.brand_name}
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`transition-opacity ${
                  isHome ? 'text-white/90 hover:text-white' : 'text-[#5C564E] hover:text-[#181614]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-full border transition-colors ${
                isHome
                  ? 'border-white/30 text-white hover:bg-white/15 backdrop-blur-sm'
                  : 'border-[#D4CBBD] text-[#181614] hover:bg-[#F3EFE9]'
              }`}
            >
              Manage Hotel <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/rooms"
              className={`inline-flex items-center text-xs font-medium px-4 py-2 rounded-full transition-colors ${
                isHome
                  ? 'bg-white text-[#181614] hover:bg-[#F3EFE9]'
                  : 'bg-[#181614] text-white hover:bg-[#2F2B27]'
              }`}
            >
              Book a Stay
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`md:hidden p-2 rounded-lg ${isHome ? 'text-white hover:bg-white/15' : 'text-[#181614] hover:bg-[#F3EFE9]'}`}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-white text-[#181614] border-b border-[#E6E0D6] px-5 py-4 space-y-3 shadow-lg">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="block py-1.5 text-sm font-medium text-[#181614]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#E6E0D6] flex gap-2.5">
              <Link
                to="/rooms"
                onClick={() => setMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg bg-[#181614] text-white text-sm font-medium"
              >
                Book a Stay
              </Link>
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg border border-[#E6E0D6] text-sm font-medium"
              >
                Manage Hotel
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="no-print border-t border-[#E6E0D6] bg-[#F3EFE9]/70 mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img src="/images/codewax-mark.svg" alt={settings.brand_name} className="h-8 w-8 rounded-lg shrink-0" />
              <span className="font-display text-xl font-medium text-[#181614]">{settings.hotel_name}</span>
            </div>
            <p className="text-sm text-[#5C564E] max-w-sm leading-relaxed">{settings.tagline}</p>
            <div className="space-y-1.5 text-xs text-[#5C564E] pt-1">
              <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#9A6B3F]" /> {settings.address}, {settings.city}, {settings.country}</p>
              <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-[#9A6B3F]" /> {settings.support_phone}</p>
              <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-[#9A6B3F]" /> {settings.support_email}</p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8C847A]">Explore</h4>
            <ul className="space-y-2 text-sm text-[#5C564E]">
              <li><Link to="/rooms" className="hover:text-[#181614]">Rooms & Suites</Link></li>
              <li><Link to="/my-bookings" className="hover:text-[#181614]">Manage Booking</Link></li>
              <li><Link to="/admin" className="hover:text-[#181614]">Staff Console</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8C847A]">Stay Policies</h4>
            <p className="text-sm text-[#5C564E] leading-relaxed">{settings.cancellation_summary}</p>
            <p className="text-xs text-[#8C847A]">
              Check-in {settings.default_check_in} · Check-out {settings.default_check_out}
            </p>
          </div>
        </div>
        <div className="border-t border-[#E6E0D6]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C847A]">
            <span>© {new Date().getFullYear()} {settings.hotel_name}. All rights reserved.</span>
            <span>Powered by <strong className="font-medium text-[#5C564E]">{settings.brand_name}</strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
