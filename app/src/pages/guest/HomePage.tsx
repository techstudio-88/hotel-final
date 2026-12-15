import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Star, Users, ShieldCheck, Clock, Sparkles } from 'lucide-react';
import { usePublicData } from '../../contexts/PublicDataContext';
import { addDaysISO, formatMoney, todayISO } from '../../lib/format';
import { AmenityIcon } from '../../components/AmenityIcon';

export function HomePage() {
  const { settings, properties, roomTypes, promoCodes, loading } = usePublicData();
  const navigate = useNavigate();

  const [propertyId, setPropertyId] = useState('all');
  const [checkIn, setCheckIn] = useState(todayISO());
  const [checkOut, setCheckOut] = useState(addDaysISO(new Date(), 2));
  const [guests, setGuests] = useState(2);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (propertyId !== 'all') params.set('property', propertyId);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    params.set('guests', String(guests));
    navigate(`/rooms?${params.toString()}`);
  };

  const featuredRooms = [...roomTypes].sort((a, b) => b.base_price - a.base_price).slice(0, 4);
  const activePromo = promoCodes[0];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative min-h-[640px] lg:min-h-[720px] flex flex-col justify-end overflow-hidden bg-[#181614]">
        <img
          src="/images/hero-hotel.jpg"
          alt={settings.hotel_name}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141210]/85 via-[#141210]/30 to-[#141210]/35" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-36 pb-12 sm:pb-16">
          <div className="max-w-2xl space-y-5">
            {activePromo && (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-3.5 py-1.5 text-xs text-white">
                <Sparkles className="w-3.5 h-3.5 text-[#E8C194]" />
                <span>
                  Use code <strong className="font-semibold tracking-wide">{activePromo.code}</strong> — {activePromo.label}
                </span>
              </div>
            )}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal text-white leading-[1.08] tracking-tight">
              {settings.hero_title}
            </h1>
            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
              {settings.hero_subtitle}
            </p>
          </div>

          {/* Floating Horizontal Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-10 rounded-2xl bg-white/95 backdrop-blur-md border border-white/60 shadow-2xl p-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-3 px-3 py-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] mb-1">
                <MapPin className="w-3 h-3 text-[#9A6B3F]" /> Destination
              </label>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-[#181614] focus:outline-none cursor-pointer"
              >
                <option value="all">All Properties</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 px-3 py-1.5 md:border-l border-[#E6E0D6]">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] mb-1">
                <CalendarDays className="w-3 h-3 text-[#9A6B3F]" /> Check-in
              </label>
              <input
                type="date"
                value={checkIn}
                min={todayISO()}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  if (e.target.value >= checkOut) {
                    setCheckOut(addDaysISO(e.target.value, 1));
                  }
                }}
                className="w-full bg-transparent text-sm font-medium text-[#181614] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 px-3 py-1.5 md:border-l border-[#E6E0D6]">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] mb-1">
                <CalendarDays className="w-3 h-3 text-[#9A6B3F]" /> Check-out
              </label>
              <input
                type="date"
                value={checkOut}
                min={addDaysISO(checkIn, 1)}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-[#181614] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 px-3 py-1.5 md:border-l border-[#E6E0D6]">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] mb-1">
                <Users className="w-3 h-3 text-[#9A6B3F]" /> Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-medium text-[#181614] focus:outline-none cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} Guest{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#181614] hover:bg-[#9A6B3F] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Check Availability <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-b border-[#E6E0D6] bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F3EFE9] text-[#9A6B3F] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="font-medium text-[#181614]">Best direct rate</div>
              <div className="text-xs text-[#8C847A]">No hidden marketplace fees</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F3EFE9] text-[#9A6B3F] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="font-medium text-[#181614]">Instant confirmation</div>
              <div className="text-xs text-[#8C847A]">Live room assignment in seconds</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F3EFE9] text-[#9A6B3F] flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div>
              <div className="font-medium text-[#181614]">Flexible cancellation</div>
              <div className="text-xs text-[#8C847A]">Self-service refunds in My Bookings</div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED ROOMS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Accommodations</p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#181614] mt-1.5">
              Rooms & Signature Suites
            </h2>
          </div>
          <Link
            to="/rooms"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#181614] hover:text-[#9A6B3F] border-b border-[#181614] hover:border-[#9A6B3F] pb-0.5 transition-colors"
          >
            View all {roomTypes.length} rooms <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl bg-[#F3EFE9] h-96 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredRooms.map((room) => (
              <Link
                key={room.id}
                to={`/rooms/${room.id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                className="group rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden hover:shadow-xl hover:border-[#D4CBBD] transition-all flex flex-col"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#F3EFE9]">
                  <img
                    src={room.image_url}
                    alt={room.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <span className="absolute top-4 left-4 rounded-full bg-white/92 backdrop-blur-sm px-3 py-1 text-[11px] font-medium text-[#181614]">
                    {room.category}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#8C847A]">{room.property?.name || ''} · {room.property?.city || ''}</p>
                      <h3 className="font-display text-2xl font-normal text-[#181614] mt-0.5 group-hover:text-[#9A6B3F] transition-colors">
                        {room.name}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-lg font-semibold tabular-nums text-[#181614]">
                        {formatMoney(room.base_price, settings.currency_symbol)}
                      </div>
                      <div className="text-[11px] text-[#8C847A]">per night</div>
                    </div>
                  </div>
                  <p className="text-sm text-[#5C564E] mt-3 line-clamp-2 leading-relaxed">{room.description}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 pt-4 border-t border-[#F0EAE0] text-xs text-[#5C564E]">
                    <span>{room.bed_type}</span>
                    <span>·</span>
                    <span>{room.size_sqft} sq ft</span>
                    <span>·</span>
                    <span>Up to {room.max_adults + room.max_children} guests</span>
                  </div>
                  {room.amenities && room.amenities.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {room.amenities.slice(0, 4).map((am) => (
                        <span
                          key={am.id}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] border border-[#E6E0D6] px-2.5 py-1 text-[11px] text-[#5C564E]"
                        >
                          <AmenityIcon name={am.icon} className="w-3 h-3 text-[#9A6B3F]" />
                          {am.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* PROPERTIES SHOWCASE */}
      <section id="properties" className="bg-[#F3EFE9]/60 border-y border-[#E6E0D6] py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Our Collection</p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#181614] mt-1.5">
              Two serene addresses, one calm standard.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {properties.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-[#E6E0D6] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/9] overflow-hidden">
                  <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#9A6B3F]">{p.property_type} · {p.city}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#181614]">
                        <Star className="w-3.5 h-3.5 fill-[#C29357] text-[#C29357]" /> {Number(p.rating).toFixed(1)}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-normal text-[#181614] mt-1">{p.name}</h3>
                    <p className="text-sm text-[#5C564E] mt-2 leading-relaxed">{p.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#F0EAE0] text-xs text-[#8C847A]">
                    <span>Check-in {p.check_in_time} · Out {p.check_out_time}</span>
                    <Link
                      to={`/rooms?property=${p.id}`}
                      className="inline-flex items-center gap-1 font-medium text-[#181614] hover:text-[#9A6B3F]"
                    >
                      Browse suites <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SANCTUARY BANNER */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-20">
        <div className="rounded-3xl overflow-hidden border border-[#E6E0D6] bg-white grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto">
            <img
              src="/images/amenity-lounge-spa.jpg"
              alt="Wellness sanctuary and tea courtyard"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Unhurried Hospitality</p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#181614] leading-tight">
              Simple booking for guests. Effortless operations for your team.
            </h2>
            <p className="text-sm sm:text-base text-[#5C564E] leading-relaxed">
              Every reservation updates live room availability, assigns a clean suite, logs payment, and generates a
              printable receipt — without juggling dozens of confusing menus.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/rooms"
                className="inline-flex items-center gap-2 rounded-full bg-[#181614] hover:bg-[#9A6B3F] text-white text-sm font-medium px-6 py-3 transition-colors"
              >
                Explore Rooms <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-[#D4CBBD] hover:bg-[#F3EFE9] text-[#181614] text-sm font-medium px-6 py-3 transition-colors"
              >
                Open Staff Console
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
