import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Printer, ShieldCheck, Tag } from 'lucide-react';
import { usePublicData } from '../../contexts/PublicDataContext';
import { supabase } from '../../lib/supabase';
import { addDaysISO, calcNights, formatMoney, formatShortDate, todayISO } from '../../lib/format';
import { AmenityIcon } from '../../components/AmenityIcon';
import { btnPrimaryCls, inputCls, labelCls, useToast } from '../../components/ui';
import { InvoiceModal, type InvoiceData } from '../../components/InvoiceModal';
import type { AvailabilityRow, BookingStatus, PaymentMethod, PaymentStatus } from '../../lib/types';

interface BookingConfirmation {
  booking_code: string;
  room_number: string;
  room_type_name: string;
  check_in: string;
  check_out: string;
  nights: number;
  nightly_rate: number;
  subtotal: number;
  discount_amount: number;
  promo_code: string;
  tax_amount: number;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
}

export function RoomDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { settings, roomTypes, promoCodes, rateRules, refundRules, loading } = usePublicData();
  const { toast } = useToast();

  const room = roomTypes.find((r) => r.id === id);
  const [activeImg, setActiveImg] = useState(0);

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || todayISO());
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || addDaysISO(new Date(), 2));
  const [adults, setAdults] = useState(Math.min(2, Number(searchParams.get('guests') || 2)));
  const [children, setChildren] = useState(0);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [specialRequests, setSpecialRequests] = useState('');

  const [availCount, setAvailCount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  useEffect(() => {
    setActiveImg(0);
  }, [id]);

  useEffect(() => {
    if (!room || !checkIn || !checkOut || checkOut <= checkIn) return;
    supabase
      .rpc('get_room_type_availability', { p_check_in: checkIn, p_check_out: checkOut })
      .then(({ data }) => {
        const match = ((data ?? []) as AvailabilityRow[]).find((r) => r.room_type_id === room.id);
        setAvailCount(match ? Number(match.available_rooms) : 0);
      });
  }, [room, checkIn, checkOut]);

  const gallery = useMemo(() => {
    if (!room) return [];
    const list = room.gallery_urls && room.gallery_urls.length > 0 ? room.gallery_urls : [room.image_url];
    return Array.from(new Set(list));
  }, [room]);

  const pricePreview = useMemo(() => {
    if (!room) return null;
    const nights = calcNights(checkIn, checkOut);
    if (nights <= 0) return null;

    // Matching seasonal rule
    const specific = rateRules.find(
      (r) => r.is_active && r.room_type_id === room.id && r.date_from <= checkIn && r.date_to >= checkIn
    );
    const globalRule = rateRules.find(
      (r) => r.is_active && r.room_type_id === null && r.date_from <= checkIn && r.date_to >= checkIn
    );
    const rule = specific || globalRule;
    const adj = rule
      ? rule.adjustment_type === 'percent'
        ? Math.round((room.base_price * rule.adjustment_value) / 100)
        : rule.adjustment_value
      : 0;
    const nightly = Math.max(0, room.base_price + adj);
    const subtotal = nightly * nights;

    const today = todayISO();
    const matchedPromo = promoInput.trim()
      ? promoCodes.find(
          (p) =>
            p.is_active &&
            p.code.toUpperCase() === promoInput.trim().toUpperCase() &&
            p.valid_from <= today &&
            p.valid_to >= today &&
            nights >= p.min_nights
        )
      : undefined;

    const discount = matchedPromo
      ? matchedPromo.discount_type === 'percent'
        ? Math.round((subtotal * matchedPromo.discount_value) / 100 * 100) / 100
        : Math.min(subtotal, matchedPromo.discount_value)
      : 0;
    const tax = Math.round(((subtotal - discount) * settings.tax_rate) / 100 * 100) / 100;
    const total = Math.max(0, subtotal - discount + tax);

    return { nights, nightly, rule, subtotal, matchedPromo, discount, tax, total };
  }, [room, checkIn, checkOut, rateRules, promoCodes, promoInput, settings.tax_rate]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('create_guest_booking', {
        p_room_type_id: room.id,
        p_check_in: checkIn,
        p_check_out: checkOut,
        p_adults: adults,
        p_children: children,
        p_guest_name: guestName,
        p_guest_email: guestEmail,
        p_guest_phone: guestPhone,
        p_promo_code: promoInput.trim(),
        p_payment_method: paymentMethod,
        p_special_requests: specialRequests,
      });
      if (error) throw error;
      setConfirmation(data as BookingConfirmation);
      toast('Reservation confirmed!', 'success');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to complete booking.';
      setErrorMsg(message);
      toast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="h-[460px] rounded-2xl bg-[#F3EFE9] animate-pulse" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl text-[#181614]">Room not found</h1>
        <Link to="/rooms" className={btnPrimaryCls}>Back to Rooms</Link>
      </div>
    );
  }

  const invoicePayload: InvoiceData | null = confirmation
    ? {
        booking_code: confirmation.booking_code,
        guest_name: guestName,
        guest_email: guestEmail,
        guest_phone: guestPhone,
        property_name: room.property?.name || settings.hotel_name,
        room_type_name: confirmation.room_type_name,
        room_number: confirmation.room_number,
        check_in: confirmation.check_in,
        check_out: confirmation.check_out,
        nights: confirmation.nights,
        adults,
        children,
        nightly_rate: confirmation.nightly_rate,
        subtotal: confirmation.subtotal,
        discount_amount: confirmation.discount_amount,
        promo_code: confirmation.promo_code,
        tax_amount: confirmation.tax_amount,
        total_amount: confirmation.total_amount,
        status: confirmation.status,
        payment_status: confirmation.payment_status,
      }
    : null;

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
        <div className="rounded-3xl border border-[#E6E0D6] bg-white p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-[#E6F1ED] text-[#2A6554] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A6B3F]">
            Reservation {confirmation.status === 'confirmed' ? 'Confirmed' : 'Received'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#181614]">
            We look forward to hosting you, {guestName.split(' ')[0]}.
          </h1>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FAF8F5] border border-[#E6E0D6] px-5 py-2 font-mono text-sm font-semibold text-[#181614]">
            Code: {confirmation.booking_code} · Room {confirmation.room_number}
          </div>

          <div className="text-left rounded-2xl bg-[#FAF8F5] border border-[#E6E0D6] p-5 space-y-2 text-sm mt-4">
            <div className="flex justify-between"><span className="text-[#5C564E]">Suite</span><span className="font-medium">{confirmation.room_type_name}</span></div>
            <div className="flex justify-between"><span className="text-[#5C564E]">Dates</span><span className="font-medium">{formatShortDate(confirmation.check_in)} → {formatShortDate(confirmation.check_out)} ({confirmation.nights} nights)</span></div>
            <div className="flex justify-between"><span className="text-[#5C564E]">Guests</span><span className="font-medium">{adults} Adult{adults > 1 ? 's' : ''}{children > 0 ? `, ${children} Child` : ''}</span></div>
            {confirmation.discount_amount > 0 && (
              <div className="flex justify-between text-[#2A6554]"><span>Discount ({confirmation.promo_code})</span><span>−{formatMoney(confirmation.discount_amount, settings.currency_symbol)}</span></div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#E6E0D6] font-semibold text-base">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(confirmation.total_amount, settings.currency_symbol)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-3">
            <button onClick={() => setShowInvoice(true)} className={btnPrimaryCls}>
              <Printer className="w-4 h-4" /> View / Print Receipt
            </button>
            <Link
              to={`/my-bookings?email=${encodeURIComponent(guestEmail)}&code=${confirmation.booking_code}`}
              className="inline-flex items-center rounded-lg border border-[#E6E0D6] px-5 py-2.5 text-sm font-medium text-[#181614] hover:bg-[#F3EFE9]"
            >
              Manage My Booking
            </Link>
          </div>
        </div>
        <InvoiceModal open={showInvoice} onClose={() => setShowInvoice(false)} invoice={invoicePayload} settings={settings} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
      <Link
        to="/rooms"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C564E] hover:text-[#181614] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Rooms & Suites
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Photos + Info */}
        <div className="lg:col-span-7 space-y-7">
          <div className="space-y-3">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-[#F3EFE9] border border-[#E6E0D6]">
              <img src={gallery[activeImg]} alt={room.name} className="w-full h-full object-cover" />
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {gallery.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`w-24 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      activeImg === idx ? 'border-[#9A6B3F]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">
              {room.property?.name} · {room.property?.city}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#181614]">{room.name}</h1>
            <div className="flex flex-wrap gap-3 text-xs text-[#5C564E]">
              <span className="rounded-full bg-[#F3EFE9] px-3 py-1">{room.category}</span>
              <span className="rounded-full bg-[#F3EFE9] px-3 py-1">{room.bed_type}</span>
              <span className="rounded-full bg-[#F3EFE9] px-3 py-1">{room.size_sqft} sq ft</span>
              <span className="rounded-full bg-[#F3EFE9] px-3 py-1">Up to {room.max_adults} adults, {room.max_children} children</span>
            </div>
            <p className="text-base text-[#5C564E] leading-relaxed pt-2">{room.description}</p>
          </div>

          {room.amenities && room.amenities.length > 0 && (
            <div className="pt-6 border-t border-[#E6E0D6]">
              <h2 className="font-display text-xl font-normal text-[#181614] mb-4">Included Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {room.amenities.map((a) => (
                  <div key={a.id} className="flex items-center gap-2.5 rounded-xl border border-[#E6E0D6] bg-white px-3.5 py-3 text-sm text-[#181614]">
                    <AmenityIcon name={a.icon} className="w-4 h-4 text-[#9A6B3F] shrink-0" />
                    <span className="truncate">{a.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {refundRules.length > 0 && (
            <div className="pt-6 border-t border-[#E6E0D6]">
              <h2 className="font-display text-xl font-normal text-[#181614] mb-3">Cancellation Policy</h2>
              <div className="rounded-2xl bg-white border border-[#E6E0D6] p-5 space-y-2.5">
                {refundRules.map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between text-sm">
                    <span className="text-[#5C564E]">{rule.label}</span>
                    <span className="font-medium text-[#181614]">{rule.refund_percent}% refund</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Booking Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 rounded-2xl border border-[#E6E0D6] bg-white p-6 sm:p-7 shadow-sm space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#F0EAE0]">
              <div>
                <span className="font-display text-3xl font-medium tabular-nums text-[#181614]">
                  {formatMoney(pricePreview?.nightly ?? room.base_price, settings.currency_symbol)}
                </span>
                <span className="text-xs text-[#8C847A]"> / night</span>
                {pricePreview?.rule && (
                  <div className="text-[11px] text-[#9A6B3F] mt-0.5">{pricePreview.rule.label} applied</div>
                )}
              </div>
              {availCount !== null && (
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                    availCount > 0 ? 'bg-[#E6F1ED] text-[#215244]' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {availCount > 0 ? `${availCount} available` : 'Sold out'}
                </span>
              )}
            </div>

            <form onSubmit={handleBook} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Check-in</label>
                  <input
                    type="date"
                    required
                    min={todayISO()}
                    value={checkIn}
                    onChange={(e) => {
                      setCheckIn(e.target.value);
                      if (e.target.value >= checkOut) setCheckOut(addDaysISO(e.target.value, 1));
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Check-out</label>
                  <input
                    type="date"
                    required
                    min={addDaysISO(checkIn, 1)}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Adults (max {room.max_adults})</label>
                  <select value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={inputCls}>
                    {Array.from({ length: room.max_adults }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Children (max {room.max_children})</label>
                  <select value={children} onChange={(e) => setChildren(Number(e.target.value))} className={inputCls}>
                    {Array.from({ length: room.max_children + 1 }, (_, i) => i).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Full Name *</label>
                <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="e.g. Rohan Mehta" className={inputCls} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Email *</label>
                  <input required type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="guest@email.com" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="+91 98..." className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Payment Preference</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className={inputCls}>
                    <option value="cash">Pay at Hotel</option>
                    <option value="upi">UPI (Instant)</option>
                    <option value="card">Card (Instant)</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Promo Code</label>
                  <div className="relative">
                    <Tag className="w-3.5 h-3.5 text-[#9A6B3F] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="WELCOME10"
                      className={`${inputCls} pl-8 uppercase`}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Special Requests (Optional)</label>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Early check-in, airport pickup, dietary notes..."
                  className={inputCls}
                />
              </div>

              {pricePreview && (
                <div className="rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5C564E]">
                    <span>{formatMoney(pricePreview.nightly, settings.currency_symbol)} × {pricePreview.nights} night{pricePreview.nights > 1 ? 's' : ''}</span>
                    <span className="tabular-nums">{formatMoney(pricePreview.subtotal, settings.currency_symbol)}</span>
                  </div>
                  {pricePreview.discount > 0 && (
                    <div className="flex justify-between text-[#2A6554]">
                      <span>Promo ({pricePreview.matchedPromo?.code})</span>
                      <span className="tabular-nums">−{formatMoney(pricePreview.discount, settings.currency_symbol)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5C564E]">
                    <span>Taxes ({settings.tax_rate}%)</span>
                    <span className="tabular-nums">{formatMoney(pricePreview.tax, settings.currency_symbol)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E6E0D6] font-semibold text-base text-[#181614]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatMoney(pricePreview.total, settings.currency_symbol)}</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || availCount === 0}
                className="w-full h-12 rounded-xl bg-[#181614] hover:bg-[#9A6B3F] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Confirming Reservation…'
                  : availCount === 0
                  ? 'Sold Out for Selected Dates'
                  : 'Confirm Reservation'}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#8C847A]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2A6554]" /> Instant room assignment · Free invoice receipt
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
