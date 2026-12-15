import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, SlidersHorizontal, Users } from 'lucide-react';
import { usePublicData } from '../../contexts/PublicDataContext';
import { supabase } from '../../lib/supabase';
import { addDaysISO, calcNights, formatMoney, todayISO } from '../../lib/format';
import { AmenityIcon } from '../../components/AmenityIcon';
import { EmptyState } from '../../components/ui';
import type { AvailabilityRow } from '../../lib/types';

export function RoomsPage() {
  const { settings, properties, roomTypes, loading } = usePublicData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [propertyId, setPropertyId] = useState(searchParams.get('property') || 'all');
  const [category, setCategory] = useState('all');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || todayISO());
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || addDaysISO(new Date(), 2));
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [availability, setAvailability] = useState<Map<string, AvailabilityRow>>(new Map());
  const [checkingAvail, setCheckingAvail] = useState(false);

  const nights = calcNights(checkIn, checkOut);

  useEffect(() => {
    const next = new URLSearchParams();
    if (propertyId !== 'all') next.set('property', propertyId);
    if (checkIn) next.set('checkIn', checkIn);
    if (checkOut) next.set('checkOut', checkOut);
    next.set('guests', String(guests));
    setSearchParams(next, { replace: true });
  }, [propertyId, checkIn, checkOut, guests, setSearchParams]);

  useEffect(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) return;
    let active = true;
    setCheckingAvail(true);
    supabase
      .rpc('get_room_type_availability', { p_check_in: checkIn, p_check_out: checkOut })
      .then(({ data }) => {
        if (!active) return;
        const map = new Map<string, AvailabilityRow>();
        ((data ?? []) as AvailabilityRow[]).forEach((row) => {
          map.set(row.room_type_id, {
            room_type_id: row.room_type_id,
            total_rooms: Number(row.total_rooms),
            available_rooms: Number(row.available_rooms),
          });
        });
        setAvailability(map);
        setCheckingAvail(false);
      });
    return () => {
      active = false;
    };
  }, [checkIn, checkOut]);

  const categories = useMemo(
    () => Array.from(new Set(roomTypes.map((r) => r.category))),
    [roomTypes]
  );

  const filtered = useMemo(() => {
    return roomTypes.filter((rt) => {
      if (propertyId !== 'all' && rt.property_id !== propertyId) return false;
      if (category !== 'all' && rt.category !== category) return false;
      if (rt.max_adults + rt.max_children < guests) return false;
      return true;
    });
  }, [roomTypes, propertyId, category, guests]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Direct Reservations</p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#181614] mt-1">
          Choose your stay
        </h1>
        <p className="text-sm text-[#5C564E] mt-2">
          Live room availability updated directly from our front desk.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#E6E0D6] bg-white p-4 mb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] block mb-1">Property</label>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="w-full rounded-lg border border-[#E6E0D6] px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-[#9A6B3F]"
          >
            <option value="all">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] flex items-center gap-1 mb-1">
            <CalendarDays className="w-3 h-3 text-[#9A6B3F]" /> Check-in
          </label>
          <input
            type="date"
            value={checkIn}
            min={todayISO()}
            onChange={(e) => {
              setCheckIn(e.target.value);
              if (e.target.value >= checkOut) setCheckOut(addDaysISO(e.target.value, 1));
            }}
            className="w-full rounded-lg border border-[#E6E0D6] px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-[#9A6B3F]"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] flex items-center gap-1 mb-1">
            <CalendarDays className="w-3 h-3 text-[#9A6B3F]" /> Check-out
          </label>
          <input
            type="date"
            value={checkOut}
            min={addDaysISO(checkIn, 1)}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full rounded-lg border border-[#E6E0D6] px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-[#9A6B3F]"
          />
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] flex items-center gap-1 mb-1">
            <Users className="w-3 h-3 text-[#9A6B3F]" /> Guests
          </label>
          <select
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="w-full rounded-lg border border-[#E6E0D6] px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-[#9A6B3F]"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} Guest{n > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#8C847A] flex items-center gap-1 mb-1">
            <SlidersHorizontal className="w-3 h-3 text-[#9A6B3F]" /> Room Style
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-[#E6E0D6] px-3 py-2 text-sm bg-[#FAF8F5] focus:outline-none focus:border-[#9A6B3F]"
          >
            <option value="all">All Styles</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#F3EFE9] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="w-5 h-5" />}
          title="No rooms match those filters"
          description="Try choosing fewer guests or switching to All Properties."
          action={
            <button
              onClick={() => {
                setPropertyId('all');
                setCategory('all');
                setGuests(2);
              }}
              className="px-4 py-2 rounded-lg bg-[#181614] text-white text-xs font-medium cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {filtered.map((rt) => {
            const av = availability.get(rt.id);
            const availCount = av?.available_rooms ?? null;
            const soldOut = availCount !== null && availCount === 0;
            return (
              <article
                key={rt.id}
                className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden grid grid-cols-1 md:grid-cols-12 hover:border-[#D4CBBD] hover:shadow-lg transition-all"
              >
                <div className="md:col-span-5 relative aspect-[16/10] md:aspect-auto bg-[#F3EFE9] overflow-hidden">
                  <img
                    src={rt.image_url}
                    alt={rt.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                  />
                  <span className="absolute top-3.5 left-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-medium text-[#181614]">
                    {rt.category}
                  </span>
                </div>

                <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#8C847A]">
                        {rt.property?.name} · {rt.property?.city}
                      </span>
                      {checkingAvail ? (
                        <span className="text-xs text-[#8C847A]">Checking dates…</span>
                      ) : availCount !== null ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            soldOut
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : availCount <= 1
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-[#E6F1ED] text-[#215244] border-[#2A6554]/20'
                          }`}
                        >
                          {soldOut ? 'Sold out for dates' : `${availCount} room${availCount > 1 ? 's' : ''} left`}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#181614] mt-1">
                      {rt.name}
                    </h2>
                    <p className="text-sm text-[#5C564E] mt-2 leading-relaxed">{rt.description}</p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5C564E] mt-4">
                      <span>{rt.bed_type}</span>
                      <span>·</span>
                      <span>{rt.size_sqft} sq ft</span>
                      <span>·</span>
                      <span>Max {rt.max_adults} adults, {rt.max_children} children</span>
                    </div>

                    {rt.amenities && rt.amenities.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-4">
                        {rt.amenities.slice(0, 6).map((a) => (
                          <span
                            key={a.id}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F5] border border-[#E6E0D6] px-2.5 py-1 text-[11px] text-[#5C564E]"
                          >
                            <AmenityIcon name={a.icon} className="w-3 h-3 text-[#9A6B3F]" />
                            {a.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-4 pt-4 border-t border-[#F0EAE0]">
                    <div>
                      <div className="text-2xl font-semibold tabular-nums text-[#181614]">
                        {formatMoney(rt.base_price, settings.currency_symbol)}
                        <span className="text-xs font-normal text-[#8C847A]"> / night</span>
                      </div>
                      {nights > 0 && (
                        <div className="text-xs text-[#8C847A] mt-0.5 tabular-nums">
                          {formatMoney(rt.base_price * nights, settings.currency_symbol)} for {nights} night
                          {nights > 1 ? 's' : ''} + taxes
                        </div>
                      )}
                    </div>

                    <Link
                      to={`/rooms/${rt.id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
                      className={`inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-colors ${
                        soldOut
                          ? 'bg-[#E6E0D6] text-[#5C564E] hover:bg-[#D4CBBD]'
                          : 'bg-[#181614] text-white hover:bg-[#9A6B3F]'
                      }`}
                    >
                      {soldOut ? 'Try Other Dates' : 'Select & Book'}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
