"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHotel } from "@/lib/hotel";
const back=(kind:"error"|"ok",value:string)=>redirect("/rate-plans?"+kind+"="+encodeURIComponent(value));
export async function addRatePlan(fd:FormData){
 const {supabase,hotelId,hotel}=await requireHotel();
 const name=String(fd.get("name")||"").trim(),roomTypeId=String(fd.get("room_type_id")||"");
 const rate=Number(fd.get("nightly_rate")),from=String(fd.get("valid_from")||"")||null,to=String(fd.get("valid_to")||"")||null;
 if(name.length<2||!roomTypeId||!Number.isFinite(rate)||rate<0||(from&&to&&to<from)) back("error","Check the rate plan details and date range.");
 const {error}=await supabase.from("rate_plans").insert({hotel_id:hotelId,room_type_id:roomTypeId,name,currency_code:hotel.currency_code,nightly_rate:rate,meal_plan:String(fd.get("meal_plan")||"room_only"),cancellation_policy:String(fd.get("cancellation_policy")||"").trim()||null,valid_from:from,valid_to:to,is_active:true});
 if(error) back("error",error.message);
 revalidatePath("/rate-plans");back("ok","Rate plan created.");
}
export async function toggleRatePlan(fd:FormData){
 const {supabase}=await requireHotel();const id=String(fd.get("id")||""),active=String(fd.get("active"))==="true";
 if(!id) back("error","Rate plan not found.");
 const {error}=await supabase.from("rate_plans").update({is_active:!active}).eq("id",id);
 if(error) back("error",error.message);
 revalidatePath("/rate-plans");back("ok",!active?"Rate plan activated.":"Rate plan paused.");
}
