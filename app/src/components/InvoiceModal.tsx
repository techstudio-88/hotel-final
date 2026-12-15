import { Printer } from 'lucide-react';
import { Modal, btnPrimaryCls, btnSecondaryCls, BookingStatusBadge, PaymentStatusBadge } from './ui';
import { formatMoney, formatShortDate } from '../lib/format';
import type { BookingStatus, HotelSettings, PaymentStatus } from '../lib/types';

export interface InvoiceData {
  booking_code: string;
  guest_name: string;
  guest_email: string;
  guest_phone?: string;
  property_name: string;
  room_type_name: string;
  room_number?: string;
  check_in: string;
  check_out: string;
  nights: number;
  adults: number;
  children: number;
  nightly_rate: number;
  subtotal: number;
  discount_amount: number;
  promo_code?: string;
  tax_amount: number;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
}

export function InvoiceModal({
  open,
  onClose,
  invoice,
  settings,
}: {
  open: boolean;
  onClose: () => void;
  invoice: InvoiceData | null;
  settings: HotelSettings;
}) {
  if (!invoice) return null;
  const sym = settings.currency_symbol;

  return (
    <Modal open={open} onClose={onClose} title={`Receipt ${invoice.booking_code}`} maxWidth="max-w-2xl">
      <div className="print-only-area rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E0D6] pb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9A6B3F] font-semibold">
              {settings.hotel_name}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#181614] mt-1">
              Booking Invoice
            </h2>
            <p className="text-xs text-[#8C847A] mt-1">
              {settings.address}, {settings.city} · {settings.support_phone}
            </p>
          </div>
          <div className="text-left sm:text-right space-y-1.5">
            <div className="font-mono text-sm font-semibold text-[#181614]">{invoice.booking_code}</div>
            <div className="flex sm:justify-end gap-1.5">
              <BookingStatusBadge status={invoice.status} />
              <PaymentStatusBadge status={invoice.payment_status} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#8C847A] font-medium mb-1">Guest Details</p>
            <p className="font-medium text-[#181614]">{invoice.guest_name}</p>
            <p className="text-[#5C564E]">{invoice.guest_email}</p>
            {invoice.guest_phone && <p className="text-[#5C564E]">{invoice.guest_phone}</p>}
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#8C847A] font-medium mb-1">Stay Summary</p>
            <p className="font-medium text-[#181614]">{invoice.property_name}</p>
            <p className="text-[#5C564E]">
              {invoice.room_type_name} {invoice.room_number ? `· Room ${invoice.room_number}` : ''}
            </p>
            <p className="text-[#5C564E]">
              {formatShortDate(invoice.check_in)} → {formatShortDate(invoice.check_out)} ({invoice.nights}{' '}
              {invoice.nights === 1 ? 'night' : 'nights'})
            </p>
            <p className="text-[#8C847A] text-xs mt-0.5">
              {invoice.adults} Adult{invoice.adults > 1 ? 's' : ''}
              {invoice.children > 0 ? `, ${invoice.children} Child${invoice.children > 1 ? 'ren' : ''}` : ''}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#FAF8F5] border border-[#E6E0D6] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E6E0D6] text-left text-[11px] uppercase tracking-wider text-[#8C847A]">
                <th className="py-2.5 px-4 font-medium">Description</th>
                <th className="py-2.5 px-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E0D6]">
              <tr>
                <td className="py-3 px-4 text-[#181614]">
                  {invoice.room_type_name} × {invoice.nights} night{invoice.nights > 1 ? 's' : ''}{' '}
                  <span className="text-[#8C847A] text-xs">({formatMoney(invoice.nightly_rate, sym)}/night)</span>
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-[#181614]">
                  {formatMoney(invoice.subtotal, sym)}
                </td>
              </tr>
              {invoice.discount_amount > 0 && (
                <tr>
                  <td className="py-2.5 px-4 text-[#2A6554]">
                    Discount {invoice.promo_code ? `(${invoice.promo_code})` : ''}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-[#2A6554]">
                    −{formatMoney(invoice.discount_amount, sym)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="py-2.5 px-4 text-[#5C564E]">Taxes & GST ({settings.tax_rate}%)</td>
                <td className="py-2.5 px-4 text-right tabular-nums text-[#5C564E]">
                  {formatMoney(invoice.tax_amount, sym)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-[#D4CBBD] bg-white">
                <td className="py-3.5 px-4 font-semibold text-[#181614]">Total Payable</td>
                <td className="py-3.5 px-4 text-right font-semibold text-lg tabular-nums text-[#181614]">
                  {formatMoney(invoice.total_amount, sym)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <p className="text-[11px] text-[#8C847A] leading-relaxed">
          Check-in from {settings.default_check_in} · Check-out by {settings.default_check_out}.{' '}
          {settings.cancellation_summary}
        </p>
      </div>

      <div className="no-print flex justify-end gap-2.5 mt-5">
        <button type="button" onClick={onClose} className={btnSecondaryCls}>
          Close
        </button>
        <button type="button" onClick={() => window.print()} className={btnPrimaryCls}>
          <Printer className="w-4 h-4" /> Print / Save PDF
        </button>
      </div>
    </Modal>
  );
}
