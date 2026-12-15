import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Amenity, HotelSettings, Property, PromoCode, RateRule, RefundRule, RoomType } from '../lib/types';

interface PublicDataValue {
  settings: HotelSettings;
  properties: Property[];
  roomTypes: RoomType[];
  amenities: Amenity[];
  promoCodes: PromoCode[];
  rateRules: RateRule[];
  refundRules: RefundRule[];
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

const PublicDataContext = createContext<PublicDataValue>({
  settings: DEFAULT_SETTINGS,
  properties: [],
  roomTypes: [],
  amenities: [],
  promoCodes: [],
  rateRules: [],
  refundRules: [],
  loading: true,
  refresh: async () => {},
});

export function PublicDataProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<HotelSettings>(DEFAULT_SETTINGS);
  const [properties, setProperties] = useState<Property[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [rateRules, setRateRules] = useState<RateRule[]>([]);
  const [refundRules, setRefundRules] = useState<RefundRule[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [sRes, pRes, aRes, rtRes, rtaRes, pcRes, rrRes, refRes] = await Promise.all([
        supabase.from('hotel_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('properties').select('*').eq('is_active', true).order('created_at'),
        supabase.from('amenities').select('*').order('category').order('name'),
        supabase.from('room_types').select('*').eq('is_active', true).order('base_price'),
        supabase.from('room_type_amenities').select('*'),
        supabase.from('promo_codes').select('*').eq('is_active', true),
        supabase.from('rate_rules').select('*').eq('is_active', true),
        supabase.from('refund_rules').select('*').eq('is_active', true).order('min_days_before', { ascending: false }),
      ]);

      if (sRes.data) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...sRes.data,
          tax_rate: Number(sRes.data.tax_rate ?? 12),
        });
      }

      const props = (pRes.data ?? []) as Property[];
      const ams = (aRes.data ?? []) as Amenity[];
      const links = (rtaRes.data ?? []) as { room_type_id: string; amenity_id: string }[];

      const amenityMap = new Map(ams.map((a) => [a.id, a]));
      const propMap = new Map(props.map((p) => [p.id, p]));

      const enrichedRooms = ((rtRes.data ?? []) as RoomType[]).map((rt) => ({
        ...rt,
        base_price: Number(rt.base_price),
        property: propMap.get(rt.property_id),
        amenities: links
          .filter((l) => l.room_type_id === rt.id)
          .map((l) => amenityMap.get(l.amenity_id))
          .filter(Boolean) as Amenity[],
      }));

      setProperties(props);
      setAmenities(ams);
      setRoomTypes(enrichedRooms);
      setPromoCodes((pcRes.data ?? []) as PromoCode[]);
      setRateRules((rrRes.data ?? []) as RateRule[]);
      setRefundRules((refRes.data ?? []) as RefundRule[]);
    } catch (err) {
      console.error('Failed loading public hotel data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (settings.hotel_name) {
      document.title = `${settings.hotel_name} — ${settings.brand_name}`;
    }
  }, [settings.hotel_name, settings.brand_name]);

  return (
    <PublicDataContext.Provider
      value={{ settings, properties, roomTypes, amenities, promoCodes, rateRules, refundRules, loading, refresh }}
    >
      {children}
    </PublicDataContext.Provider>
  );
}

export function usePublicData() {
  return useContext(PublicDataContext);
}
