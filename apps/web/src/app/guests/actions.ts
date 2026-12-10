"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHotel } from "@/lib/hotel";

export async function addGuest(fd: FormData) {
  const { supabase, hotelId } = await requireHotel();
  const s = (k: string) => String(fd.get(k) || "").trim() || null;
  const { error } = await supabase.from("guests").insert({
    hotel_id: hotelId, first_name: s("first_name") ?? "", last_name: s("last_name"), email: s("email"), phone: s("phone"), notes: s("notes")
  });
  revalidatePath("/guests");
  redirect(error ? `/guests?error=${encodeURIComponent(error.message)}` : "/guests?ok=Guest added");
}
