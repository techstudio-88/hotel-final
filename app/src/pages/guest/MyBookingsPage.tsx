import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck2, Printer, RotateCcw, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePublicData } from '../../contexts/PublicDataContext';
import { formatMoney, formatShortDate } from '../../lib/format';
import {
  BookingStatusBadge,
  EmptyState,
  Modal,
  PaymentStatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
  useToast,
} from '../../components/ui';
import { InvoiceModal, type InvoiceData } from '../../components/InvoiceModal';
import type { GuestBookingLookup } from '../../lib/types';

export function MyBookingsPage() {
  const { settings } = usePublicData();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [results, setResults] = useState<GuestBookingLookup[] | null>(null);
  const [searching, setSearching] = useState(false);

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [refundTarget, setRefundTarget] = useState<GuestBookingLookup | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const runSearch = async (targetEmail: string, targetCode: string) => {
    if (!targetEmail.trim()) return;
    setSearching(true);
    try {
      const { data, error } = await supabase.rpc('lookup_guest_bookings', {
        p_email: targetEmail.trim(),
        p_booking_code: targetCode.trim() || null,
      });
      if (error) throw error;
      setResults((data ?? []) as GuestBookingLookup[]);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Unable to search bookings', 'error');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const initialEmail = searchParams.get('email');
    if (initialEmail) {
      runSearch(initialEmail, searchParams.get('code') || '');
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(email, code);
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setSubmittingRefund(true);
    try {
      const { data, error } = await supabase.rpc('request_guest_refund', {
        p_booking_code: refundTarget.booking_code,
        p_email: refundTarget.guest_email,
        p_reason: refundReason,
      });
      if (error) throw error;
      const res = data as { refund_percent: number; requested_amount: number };
      toast(
        `Refund request submitted (${res.refund_percent}% · ${formatMoney(res.requested_amount, settings.currency_symbol)}).`,
        'success'
      );
      setRefundTarget(null);
      setRefundReason('');
      runSearch(email, code);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Unable to request refund', 'error');
    } finally {
      setSubmittingRefund(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Self-Service</p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#181614] mt-1">
          Find & manage your booking
        </h1>
        <p className="text-sm text-[#5C564E] mt-2">
          Enter the email address used during booking to view your receipt or request a cancellation/refund.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E6E0D6] bg-white p-5 mb-10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5">
          <label className={labelCls}>Guest Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav.mehta@example.com"
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-4">
          <label className={labelCls}>Booking Code (Optional)</label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CW-10401"
            className={`${inputCls} uppercase`}
          />
        </div>
        <div className="sm:col-span-3">
          <button type="submit" disabled={searching} className={`${btnPrimaryCls} w-full h-[42px]`}>
            <Search className="w-4 h-4" /> {searching ? 'Looking up…' : 'Find Booking'}
          </button>
        </div>
      </form>

      {results === null ? (
        <div className="rounded-2xl border border-dashed border-[#D4CBBD] bg-white/60 p-10 text-center space-y-2">
          <CalendarCheck2 className="w-6 h-6 text-[#9A6B3F] mx-auto" />
          <p className="text-sm font-medium text-[#181614]">No login needed for guests</p>
          <p className="text-xs text-[#8C847A]">
            Your stay details, printable receipt, and refund status appear instantly once verified.
          </p>
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="No matching reservations found"
          description="Double-check the email address and optional booking code."
        />
      ) : (
        <div className="space-y-5">
          {results.map((b) => (
            <div key={b.id} className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-4 aspect-[16/10] sm:aspect-auto bg-[#F3EFE9]">
                <img src={b.room_image_url} alt={b.room_type_name} className="w-full h-full object-cover" />
              </div>
              <div className="sm:col-span-8 p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#9A6B3F]">{b.booking_code} · Room {b.room_number}</span>
                    <div className="flex gap-1.5">
                      <BookingStatusBadge status={b.status} />
                      <PaymentStatusBadge status={b.payment_status} />
                    </div>
                  </div>
                  <h2 className="font-display text-2xl font-normal text-[#181614] mt-1">{b.room_type_name}</h2>
                  <p className="text-xs text-[#8C847A]">{b.property_name}, {b.property_city}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-xs">
                    <div>
                      <div className="text-[#8C847A]">Check-in</div>
                      <div className="font-medium text-[#181614]">{formatShortDate(b.check_in)}</div>
                    </div>
                    <div>
                      <div className="text-[#8C847A]">Check-out</div>
                      <div className="font-medium text-[#181614]">{formatShortDate(b.check_out)}</div>
                    </div>
                    <div>
                      <div className="text-[#8C847A]">Total ({b.nights}n)</div>
                      <div className="font-semibold text-[#181614] tabular-nums">
                        {formatMoney(b.total_amount, settings.currency_symbol)}
                      </div>
                    </div>
                  </div>
                  {b.refund_status && (
                    <div className="mt-3 rounded-lg bg-[#FAF8F5] border border-[#E6E0D6] px-3 py-2 text-xs text-[#5C564E]">
                      Refund request: <strong className="uppercase">{b.refund_status}</strong>{' '}
                      {b.refund_amount ? `(${formatMoney(b.refund_amount, settings.currency_symbol)})` : ''}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-3 border-t border-[#F0EAE0]">
                  <button
                    onClick={() =>
                      setInvoice({
                        booking_code: b.booking_code,
                        guest_name: b.guest_name,
                        guest_email: b.guest_email,
                        guest_phone: b.guest_phone,
                        property_name: b.property_name,
                        room_type_name: b.room_type_name,
                        room_number: b.room_number,
                        check_in: b.check_in,
                        check_out: b.check_out,
                        nights: b.nights,
                        adults: b.adults,
                        children: b.children,
                        nightly_rate: b.nightly_rate,
                        subtotal: b.subtotal,
                        discount_amount: b.discount_amount,
                        tax_amount: b.tax_amount,
                        total_amount: b.total_amount,
                        status: b.status,
                        payment_status: b.payment_status,
                      })
                    }
                    className={btnSecondaryCls}
                  >
                    <Printer className="w-3.5 h-3.5" /> Receipt
                  </button>
                  {b.status !== 'cancelled' && b.status !== 'checked_out' && b.refund_status !== 'pending' && (
                    <button
                      onClick={() => {
                        setRefundTarget(b);
                        setRefundReason('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Request Refund / Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <InvoiceModal open={Boolean(invoice)} onClose={() => setInvoice(null)} invoice={invoice} settings={settings} />

      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`Request Refund · ${refundTarget?.booking_code}`}
        subtitle="Calculated automatically using our cancellation policy."
      >
        <form onSubmit={handleRefundSubmit} className="space-y-4">
          <p className="text-xs text-[#5C564E] bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg p-3 leading-relaxed">
            {settings.cancellation_summary}
          </p>
          <div>
            <label className={labelCls}>Reason for cancellation or refund *</label>
            <textarea
              required
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="e.g. Travel plans changed"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setRefundTarget(null)} className={btnSecondaryCls}>
              Keep Booking
            </button>
            <button
              type="submit"
              disabled={submittingRefund}
              className="rounded-lg bg-rose-600 hover:bg-rose-700 px-4 py-2 text-sm font-medium text-white cursor-pointer disabled:opacity-50"
            >
              {submittingRefund ? 'Submitting…' : 'Submit Refund Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
