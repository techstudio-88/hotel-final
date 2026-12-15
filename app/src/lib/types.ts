export interface HotelSettings {
  id: number;
  brand_name: string;
  hotel_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  support_email: string;
  support_phone: string;
  address: string;
  city: string;
  country: string;
  currency_code: string;
  currency_symbol: string;
  tax_rate: number;
  default_check_in: string;
  default_check_out: string;
  allow_instant_booking: boolean;
  cancellation_summary: string;
  updated_at?: string;
}

export interface Property {
  id: string;
  name: string;
  property_type: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  check_in_time: string;
  check_out_time: string;
  rating: number;
  description: string;
  image_url: string;
  is_active: boolean;
  created_at?: string;
}

export interface Amenity {
  id: string;
  name: string;
  icon: string;
  category: string;
  created_at?: string;
}

export interface RoomType {
  id: string;
  property_id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  base_price: number;
  max_adults: number;
  max_children: number;
  bed_type: string;
  size_sqft: number;
  image_url: string;
  gallery_urls: string[];
  is_active: boolean;
  created_at?: string;
  amenities?: Amenity[];
  property?: Property;
}

export type HousekeepingStatus = 'clean' | 'occupied' | 'dirty' | 'maintenance';

export interface PhysicalRoom {
  id: string;
  property_id: string;
  room_type_id: string;
  room_number: string;
  floor: number;
  housekeeping_status: HousekeepingStatus;
  notes: string;
  is_active: boolean;
  created_at?: string;
}

export interface Guest {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  id_type: string;
  id_number: string;
  city: string;
  country: string;
  is_vip: boolean;
  notes: string;
  created_at?: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';
export type PaymentMethod = 'card' | 'upi' | 'cash' | 'bank_transfer' | 'online';

export interface Booking {
  id: string;
  booking_code: string;
  property_id: string;
  room_type_id: string;
  room_id: string | null;
  guest_id: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  nights: number;
  adults: number;
  children: number;
  nightly_rate: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  promo_code: string;
  source: string;
  special_requests: string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  created_at?: string;
  updated_at?: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  booking_code: string;
  guest_name: string;
  amount: number;
  method: PaymentMethod;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  reference: string;
  notes: string;
  paid_at: string;
  created_at?: string;
}

export interface RefundRequest {
  id: string;
  booking_id: string;
  booking_code: string;
  guest_name: string;
  guest_email: string;
  requested_amount: number;
  approved_amount: number;
  refund_percent: number;
  reason: string;
  admin_note: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  resolved_at?: string | null;
}

export interface PromoCode {
  id: string;
  code: string;
  label: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_nights: number;
  valid_from: string;
  valid_to: string;
  is_active: boolean;
  created_at?: string;
}

export interface RateRule {
  id: string;
  room_type_id: string | null;
  label: string;
  adjustment_type: 'percent' | 'fixed';
  adjustment_value: number;
  date_from: string;
  date_to: string;
  is_active: boolean;
  created_at?: string;
}

export interface RefundRule {
  id: string;
  label: string;
  min_days_before: number;
  refund_percent: number;
  is_active: boolean;
  created_at?: string;
}

export interface StaffMember {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'Owner' | 'Manager' | 'Front Desk' | 'Housekeeping';
  is_active: boolean;
  created_at?: string;
}

export interface AvailabilityRow {
  room_type_id: string;
  total_rooms: number;
  available_rooms: number;
}

export interface GuestBookingLookup {
  id: string;
  booking_code: string;
  property_name: string;
  property_city: string;
  room_type_name: string;
  room_image_url: string;
  room_number: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  nights: number;
  adults: number;
  children: number;
  nightly_rate: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  special_requests: string;
  created_at: string;
  refund_status: string | null;
  refund_amount: number | null;
}
