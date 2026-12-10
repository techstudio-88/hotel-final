"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHotel } from "@/lib/hotel";
export async function saveRoomFeatures(fd:FormData){
 const {supabase}=await requireHotel();
 const id=String(fd.get("id")||"");
 const amenities=String(fd.get("amenities")||"").split(",").map(v=>v.trim()).filter(Boolean).slice(0,40);
 if(!id) redirect("/features?error=Room+type+not+found");
 const {error}=await supabase.from("room_types").update({amenities,updated_at:new Date().toISOString()}).eq("id",id);
 if(error) redirect("/features?error="+encodeURIComponent(error.message));
 revalidatePath("/features");revalidatePath("/rooms");
 redirect("/features?ok=Room+features+saved");
}
