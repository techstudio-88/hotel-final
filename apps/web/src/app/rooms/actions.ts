"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHotel } from "@/lib/hotel";

export async function addRoomType(fd: FormData) {
  const { supabase, hotelId } = await requireHotel();
  const { error } = await supabase.from("room_types").insert({
    hotel_id: hotelId, name: String(fd.get("name")).trim(), code: String(fd.get("code") || "").trim() || null,
    base_rate: Number(fd.get("base_rate") || 0), max_adults: Number(fd.get("max_adults") || 2), max_children: Number(fd.get("max_children") || 0)
  });
  revalidatePath("/rooms");
  redirect(error ? `/rooms?error=${encodeURIComponent(error.message)}` : "/rooms?ok=Room type added");
}

export async function addRoom(fd: FormData) {
  const { supabase, hotelId } = await requireHotel();
  const { error } = await supabase.from("rooms").insert({
    hotel_id: hotelId, room_type_id: String(fd.get("room_type_id")), room_number: String(fd.get("room_number")).trim(),
    floor_label: String(fd.get("floor_label") || "") || null
  });
  revalidatePath("/rooms");
  redirect(error ? `/rooms?error=${encodeURIComponent(error.message)}` : "/rooms?ok=Room added");
}

export async function setRoomStatus(fd: FormData) {
  const { supabase } = await requireHotel();
  const { error } = await supabase.from("rooms").update({ status: String(fd.get("status")), updated_at: new Date().toISOString() }).eq("id", String(fd.get("id")));
  revalidatePath("/rooms");
  redirect(error ? `/rooms?error=${encodeURIComponent(error.message)}` : "/rooms?ok=Room updated");
}
