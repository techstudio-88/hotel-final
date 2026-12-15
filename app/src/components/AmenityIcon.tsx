import React from 'react';
import {
  Wifi,
  Waves,
  Coffee,
  Wind,
  Bath,
  Sparkles,
  Sun,
  Laptop,
  Car,
  Utensils,
  Check,
  Tv,
  Dumbbell,
  ShieldCheck,
  KeyRound,
  Wine,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  wifi: Wifi,
  waves: Waves,
  coffee: Coffee,
  wind: Wind,
  bath: Bath,
  sparkles: Sparkles,
  sun: Sun,
  laptop: Laptop,
  car: Car,
  utensils: Utensils,
  tv: Tv,
  dumbbell: Dumbbell,
  shield: ShieldCheck,
  key: KeyRound,
  wine: Wine,
};

export const AMENITY_ICON_OPTIONS = Object.keys(ICON_MAP);

export function AmenityIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name] || Check;
  return <Icon className={className} />;
}
