import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type {
  Amenity,
  Booking,
  Guest,
  HotelSettings,
  Payment,
  PhysicalRoom,
  PromoCode,
  Property,
  RateRule,
  RefundRequest,
  RefundRule,
  RoomType,
  StaffMember,
} from '../lib/types';

export interface AdminDataValue {
  settings: HotelSettings;
  properties: Property[];
  amenities: Amenity[];
  roomTypes: RoomType[];
  roomTypeAmenityIds: Record<string, string[]>;
  rooms: PhysicalRoom[];
  guests: Guest[];
  bookings: Booking[];
  payments: Payment[];
  refundRequests: RefundRequest[];
  promoCodes: PromoCode[];
  rateRules: RateRule[];
  refundRules: RefundRule[];
  staffMembers: StaffMember[];
  loading: boolean;
  refresh: () => Promise<void>;
}

const DEFAULT_SETTINGS: HotelSettings = {
  id: 1,
  brand_name: 'codewax.dev',
  hotel_name: 'Aurelia Bay & Residences',
  tagline: 'Calm luxury stays, effortlessly managed.',
  hero_title: 'Spaces designed for quiet mornings.',
  hero_subtitle:
    'Curated boutique suites, sunlit courtyards, and effortless direct booking across our signature properties.',
  support_email: 'reservations@aureliabay.com',
  support_phone: '+91 98100 44210',
  address: '14 Harbor Promenade, Coastal District',
  city: 'Goa',
  country: 'India',
  currency_code: 'INR',
  currency_symbol: '₹',
  tax_rate: 12,
  default_check_in: '14:00',
  default_check_out: '11:00',
  allow_instant_booking: true,
  cancellation_summary: 'Free cancellation up to 7 days before check-in. 50% refund between 2–6 days prior.',
};

const AdminDataContext = createContext<AdminDataValue>({
  settings: DEFAULT_SETTINGS,
  properties: [],
  amenities: [],
  roomTypes: [],
  roomTypeAmenityIds: {},
  rooms: [],
  guests: [],
  bookings: [],
  payments: [],
  refundRequests: [],
  promoCodes: [],
  rateRules: [],
  refundRules: [],
  staffMembers: [],
  loading: true,
  refresh: async () => {},
});

export function AdminDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<HotelSettings>(DEFAULT_SETTINGS);
  const [properties, setProperties] = useState<Property[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [roomTypeAmenityIds, setRoomTypeAmenityIds] = useState<Record<string, string[]>>({});
  const [rooms, setRooms] = useState<PhysicalRoom[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [refundRequests, setRefundRequests] = useState<RefundRequest[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [rateRules, setRateRules] = useState<RateRule[]>([]);
  const [refundRules, setRefundRules] = useState<RefundRule[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const [
        sRes,
        pRes,
        aRes,
        rtRes,
        rtaRes,
        rRes,
        gRes,
        bRes,
        payRes,
        refReqRes,
        pcRes,
        rrRes,
        refRuleRes,
        stRes,
      ] = await Promise.all([
        supabase.from('hotel_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('properties').select('*').order('created_at'),
        supabase.from('amenities').select('*').order('category').order('name'),
        supabase.from('room_types').select('*').order('created_at'),
        supabase.from('room_type_amenities').select('*'),
        supabase.from('rooms').select('*').order('room_number'),
        supabase.from('guests').select('*').order('created_at', { ascending: false }),
        supabase.from('bookings').select('*').order('created_at', { ascending: false }),
        supabase.from('payments').select('*').order('paid_at', { ascending: false }),
        supabase.from('refund_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('promo_codes').select('*').order('created_at', { ascending: false }),
        supabase.from('rate_rules').select('*').order('date_from'),
        supabase.from('refund_rules').select('*').order('min_days_before', { ascending: false }),
        supabase.from('staff_members').select('*').order('created_at'),
      ]);

      if (sRes.data) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...sRes.data,
          tax_rate: Number(sRes.data.tax_rate ?? 12),
        });
      }

      const map: Record<string, string[]> = {};
      ((rtaRes.data ?? []) as { room_type_id: string; amenity_id: string }[]).forEach((row) => {
        if (!map[row.room_type_id]) map[row.room_type_id] = [];
        map[row.room_type_id].push(row.amenity_id);
      });

      setProperties((pRes.data ?? []) as Property[]);
      setAmenities((aRes.data ?? []) as Amenity[]);
      setRoomTypes(
        ((rtRes.data ?? []) as RoomType[]).map((rt) => ({
          ...rt,
          base_price: Number(rt.base_price),
        }))
      );
      setRoomTypeAmenityIds(map);
      setRooms((rRes.data ?? []) as PhysicalRoom[]);
      setGuests((gRes.data ?? []) as Guest[]);
      setBookings(
        ((bRes.data ?? []) as Booking[]).map((b) => ({
          ...b,
          nightly_rate: Number(b.nightly_rate),
          subtotal: Number(b.subtotal),
          discount_amount: Number(b.discount_amount),
          tax_amount: Number(b.tax_amount),
          total_amount: Number(b.total_amount),
        }))
      );
      setPayments(
        ((payRes.data ?? []) as Payment[]).map((p) => ({
          ...p,
          amount: Number(p.amount),
        }))
      );
      setRefundRequests(
        ((refReqRes.data ?? []) as RefundRequest[]).map((rr) => ({
          ...rr,
          requested_amount: Number(rr.requested_amount),
          approved_amount: Number(rr.approved_amount),
        }))
      );
      setPromoCodes((pcRes.data ?? []) as PromoCode[]);
      setRateRules((rrRes.data ?? []) as RateRule[]);
      setRefundRules((refRuleRes.data ?? []) as RefundRule[]);
      setStaffMembers((stRes.data ?? []) as StaffMember[]);
    } catch (err) {
      console.error('Admin data load error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <AdminDataContext.Provider
      value={{
        settings,
        properties,
        amenities,
        roomTypes,
        roomTypeAmenityIds,
        rooms,
        guests,
        bookings,
        payments,
        refundRequests,
        promoCodes,
        rateRules,
        refundRules,
        staffMembers,
        loading,
        refresh,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  return useContext(AdminDataContext);
}
