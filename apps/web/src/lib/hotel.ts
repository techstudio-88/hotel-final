import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireHotel() {
  const supabase = await createClient();
  if (!supabase) redirect("/login");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: m } = await supabase
    .from("hotel_members")
    .select("hotel_id, role, hotels(name, currency_code, timezone)")
    .eq("user_id", user.id).eq("status", "active").limit(1).maybeSingle();
  if (!m) redirect("/setup");
  const hotel = m.hotels as unknown as { name: string; currency_code: string; timezone: string };
  return { supabase, user, hotelId: m.hotel_id as string, role: m.role as string, hotel };
}

const MESSAGES: Record<string, string> = {
  room_unavailable: "One of those rooms was just booked for these dates. Pick different rooms or dates.",
  over_capacity: "Guest count is higher than the selected rooms allow.",
  invalid_dates: "Check-out must be after check-in.",
  no_rooms_selected: "Select at least one room.",
  guest_not_found: "Choose a guest first.",
  too_early: "Check-in opens on the arrival date.",
  stay_ended: "This stay has already ended.",
  room_not_ready: "A room is occupied, in maintenance or out of service.",
  balance_due: "Collect the outstanding balance before check-out.",
  overpayment: "That payment is more than the balance due.",
  invalid_status: "That action isn't available for this reservation's current status.",
  forbidden: "Your role doesn't allow this action.",
  invalid_amount: "Enter an amount greater than zero."
};
export const friendly = (code?: string) => (code ? MESSAGES[code] ?? code : "");

export const money = (n: number | string, cur: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(Number(n));
