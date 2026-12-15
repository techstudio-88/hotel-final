import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { BookingStatus, HousekeepingStatus, PaymentStatus } from '../lib/types';

// --- Toast Notification System ---
interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastContextValue {
  toast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto animate-fade-up flex items-start gap-2.5 rounded-xl border border-[#E6E0D6] bg-white px-4 py-3 shadow-lg text-sm text-[#181614]"
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-[#2A6554] mt-0.5 shrink-0" />}
            {t.tone === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />}
            {t.tone === 'info' && <Info className="w-4 h-4 text-[#9A6B3F] mt-0.5 shrink-0" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-[#8C847A] hover:text-[#181614]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

// --- Brand Logo ---
export function BrandMark({
  brandName = 'codewax.dev',
  light = false,
  compact = false,
}: {
  brandName?: string;
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src={compact ? '/images/codewax-mark.svg' : '/images/codewax-logo.svg'}
        alt={brandName}
        className={compact ? 'h-8 w-8 rounded-lg shrink-0' : 'h-8 w-auto'}
        style={light ? { filter: 'brightness(1.05)' } : undefined}
      />
      {compact && (
        <span className={`font-semibold tracking-tight text-sm ${light ? 'text-white' : 'text-[#181614]'}`}>
          {brandName}
        </span>
      )}
    </div>
  );
}

// --- Status Badges ---
const BOOKING_STYLES: Record<BookingStatus, { bg: string; text: string; label: string; dot: string }> = {
  pending: { bg: 'bg-amber-50 border-amber-200/70', text: 'text-amber-800', label: 'Pending', dot: 'bg-amber-500' },
  confirmed: { bg: 'bg-[#E6F1ED] border-[#2A6554]/20', text: 'text-[#215244]', label: 'Confirmed', dot: 'bg-[#2A6554]' },
  checked_in: { bg: 'bg-sky-50 border-sky-200/80', text: 'text-sky-800', label: 'Checked In', dot: 'bg-sky-600' },
  checked_out: { bg: 'bg-[#F3EFE9] border-[#E6E0D6]', text: 'text-[#5C564E]', label: 'Checked Out', dot: 'bg-[#8C847A]' },
  cancelled: { bg: 'bg-rose-50 border-rose-200/80', text: 'text-rose-700', label: 'Cancelled', dot: 'bg-rose-500' },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const s = BOOKING_STYLES[status] || BOOKING_STYLES.confirmed;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap ${s.bg} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

const PAYMENT_STYLES: Record<PaymentStatus | 'pending' | 'failed', { bg: string; text: string; label: string }> = {
  paid: { bg: 'bg-[#E6F1ED] border-[#2A6554]/20', text: 'text-[#215244]', label: 'Paid' },
  partial: { bg: 'bg-amber-50 border-amber-200/70', text: 'text-amber-800', label: 'Partial' },
  unpaid: { bg: 'bg-stone-100 border-stone-200', text: 'text-stone-700', label: 'Unpaid' },
  pending: { bg: 'bg-amber-50 border-amber-200/70', text: 'text-amber-800', label: 'Pending' },
  refunded: { bg: 'bg-violet-50 border-violet-200/80', text: 'text-violet-700', label: 'Refunded' },
  failed: { bg: 'bg-rose-50 border-rose-200/80', text: 'text-rose-700', label: 'Failed' },
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus | 'pending' | 'failed' }) {
  const mapped = PAYMENT_STYLES[status] || PAYMENT_STYLES.unpaid;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap ${mapped.bg} ${mapped.text}`}>
      {mapped.label}
    </span>
  );
}

export const HOUSEKEEPING_META: Record<HousekeepingStatus, { label: string; badge: string; card: string; dot: string }> = {
  clean: { label: 'Clean', badge: 'bg-[#E6F1ED] text-[#215244] border-[#2A6554]/20', card: 'bg-white border-[#E6E0D6] hover:border-[#2A6554]', dot: 'bg-[#2A6554]' },
  occupied: { label: 'Occupied', badge: 'bg-sky-50 text-sky-800 border-sky-200/80', card: 'bg-sky-50/40 border-sky-200 hover:border-sky-400', dot: 'bg-sky-600' },
  dirty: { label: 'Needs Cleaning', badge: 'bg-amber-50 text-amber-800 border-amber-200/70', card: 'bg-amber-50/40 border-amber-200 hover:border-amber-400', dot: 'bg-amber-500' },
  maintenance: { label: 'Maintenance', badge: 'bg-rose-50 text-rose-700 border-rose-200/80', card: 'bg-rose-50/40 border-rose-200 hover:border-rose-400', dot: 'bg-rose-500' },
};

export function HousekeepingBadge({ status }: { status: HousekeepingStatus }) {
  const m = HOUSEKEEPING_META[status] || HOUSEKEEPING_META.clean;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-medium whitespace-nowrap ${m.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

// --- Modal ---
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#181614]/45 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl border border-[#E6E0D6] bg-white shadow-2xl animate-fade-up`}
      >
        <div className="no-print flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E6E0D6]">
          <div>
            <h3 className="font-display text-xl font-medium text-[#181614] leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-[#8C847A] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C847A] hover:text-[#181614] hover:bg-[#F3EFE9] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
      </div>
    </div>
  );
}

// --- Drawer ---
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#181614]/40 backdrop-blur-[2px]">
      <div className="flex-1" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg h-full bg-white border-l border-[#E6E0D6] shadow-2xl flex flex-col animate-slide-right">
        <div className="no-print flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E6E0D6]">
          <div>
            <h3 className="font-display text-xl font-medium text-[#181614] leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-[#8C847A] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C847A] hover:text-[#181614] hover:bg-[#F3EFE9] transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
      </div>
    </div>
  );
}

// --- Confirm Dialog ---
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#5C564E] leading-relaxed">{message}</p>
      <div className="flex justify-end gap-2.5 mt-6">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-[#E6E0D6] text-sm font-medium text-[#181614] hover:bg-[#F3EFE9] transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="px-4 py-2 rounded-lg bg-rose-600 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
        >
          {busy ? 'Working...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// --- Shared Form Input Class Constants ---
export const inputCls =
  'w-full rounded-lg border border-[#E6E0D6] bg-white px-3.5 py-2.5 text-sm text-[#181614] placeholder:text-[#A49B8E] focus:outline-none focus:border-[#9A6B3F] focus:ring-2 focus:ring-[#9A6B3F]/15 transition-colors';

export const labelCls = 'block text-xs font-medium text-[#5C564E] mb-1.5';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#181614] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2F2B27] disabled:opacity-50 transition-colors cursor-pointer';

export const btnBronzeCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#9A6B3F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#825731] disabled:opacity-50 transition-colors cursor-pointer';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6E0D6] bg-white px-3.5 py-2 text-sm font-medium text-[#181614] hover:bg-[#F3EFE9] disabled:opacity-50 transition-colors cursor-pointer';

// --- Empty State ---
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-[#D4CBBD] bg-white/60">
      <div className="w-11 h-11 rounded-full bg-[#F3EFE9] text-[#9A6B3F] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h4 className="font-medium text-[#181614] text-sm">{title}</h4>
      <p className="text-xs text-[#8C847A] mt-1 max-w-xs leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
