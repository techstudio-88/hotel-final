import { differenceInCalendarDays, format, parseISO } from 'date-fns';

export function formatMoney(amount: number, symbol = '₹'): string {
  const num = Number(amount || 0);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
  return `${symbol}${formatted}`;
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr.slice(0, 10)), 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
}

export function formatMonthDay(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr.slice(0, 10)), 'dd MMM');
  } catch {
    return dateStr;
  }
}

export function calcNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  try {
    const diff = differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn));
    return diff > 0 ? diff : 0;
  } catch {
    return 0;
  }
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function addDaysISO(base: string | Date, days: number): string {
  const d = typeof base === 'string' ? parseISO(base) : new Date(base);
  d.setDate(d.getDate() + days);
  return format(d, 'yyyy-MM-dd');
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function generateBookingCode(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `CW-${num}`;
}

export const IMAGE_PRESETS = [
  { label: 'Oceanfront Suite', url: '/images/room-ocean-suite.jpg' },
  { label: 'Garden Plunge Villa', url: '/images/room-garden-villa.jpg' },
  { label: 'Deluxe King Room', url: '/images/room-deluxe-king.jpg' },
  { label: 'Sunlit Family Loft', url: '/images/room-family-loft.jpg' },
  { label: 'Executive Twin Room', url: '/images/room-executive-twin.jpg' },
  { label: 'Resort Waterfront', url: '/images/hero-hotel.jpg' },
  { label: 'Boutique Courtyard', url: '/images/property-boutique.jpg' },
  { label: 'Spa & Tea Lounge', url: '/images/amenity-lounge-spa.jpg' },
];
