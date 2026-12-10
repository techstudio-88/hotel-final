"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHotel } from "@/lib/hotel";

const back = (path: string, kind: "error" | "ok", v: string) => redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(v)}`);

export async function createReservationAction(fd: FormData) {
  const { supabase, hotelId } = await requireHotel();
  const ci = String(fd.get("check_in")), co = String(fd.get("check_out"));
  const here = `/reservations/new?check_in=${ci}&check_out=${co}`;
  const { error } = await supabase.rpc("create_reservation", {
    p_hotel_id: hotelId,
    p_guest_id: String(fd.get("guest_id") || ""),
    p_check_in: ci,
    p_check_out: co,
    p_room_ids: fd.getAll("room_id").map(String),
    p_adults: Number(fd.get("adults") || 1),
    p_children: Number(fd.get("children") || 0),
    p_special_requests: String(fd.get("special_requests") || "") || null
  });
  if (error) back(here, "error", error.message);
  revalidatePath("/reservations");
  back("/reservations", "ok", "Reservation created");
}

export async function transitionAction(fd: FormData) {
  const { supabase } = await requireHotel();
  const id = String(fd.get("id"));
  const intent = String(fd.get("intent"));
  const rpc = intent === "check_in" ? supabase.rpc("check_in_reservation", { p_reservation_id: id })
    : intent === "check_out" ? supabase.rpc("check_out_reservation", { p_reservation_id: id, p_allow_balance: fd.get("force") === "1" })
    : supabase.rpc("cancel_reservation", { p_reservation_id: id });
  const { error } = await rpc;
  if (error) back("/reservations", "error", error.message);
  revalidatePath("/reservations");
  back("/reservations", "ok", intent === "check_in" ? "Guest checked in" : intent === "check_out" ? "Guest checked out" : "Reservation cancelled");
}

export async function paymentAction(fd: FormData) {
  const { supabase } = await requireHotel();
  const { error } = await supabase.rpc("record_payment", {
    p_reservation_id: String(fd.get("id")),
    p_amount: Number(fd.get("amount")),
    p_method: String(fd.get("method") || "cash")
  });
  if (error) back("/reservations", "error", error.message);
  revalidatePath("/reservations");
  back("/reservations", "ok", "Payment recorded");
}
