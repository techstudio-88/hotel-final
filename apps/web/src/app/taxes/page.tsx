import {Shell} from "@/components/shell";
import {requireHotel} from "@/lib/hotel";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
async function saveTax(fd:FormData){
 "use server";
 const {supabase,hotelId,role,hotel}=await requireHotel();
 if(!["owner","manager","admin"].includes(role))redirect("/taxes?error=forbidden");
 const rate=Number(fd.get("tax_percent"));if(!Number.isFinite(rate)||rate<0||rate>100)redirect("/taxes?error=invalid");
 const settings={...(hotel.settings??{}),tax_percent:rate};
 const {error}=await supabase.from("hotels").update({settings,updated_at:new Date().toISOString()}).eq("id",hotelId);
 if(error)redirect("/taxes?error=save");revalidatePath("/taxes");redirect("/taxes?ok=1");
}
export default async function Taxes({searchParams}:{searchParams:Promise<{error?:string;ok?:string}>}){
 const sp=await searchParams,{hotel,role}=await requireHotel(),rate=Number(hotel.settings?.tax_percent??0),canEdit=["owner","manager","admin"].includes(role);
 return <Shell active="/taxes" title="Taxes" hotelName={hotel.name}>{sp.error&&<div className="flash err">{sp.error==="forbidden"?"Only hotel managers can change tax settings.":sp.error==="invalid"?"Enter a tax rate from 0 to 100.":"Tax settings could not be saved."}</div>}{sp.ok&&<div className="flash ok">Tax rate saved. New reservations will calculate tax automatically.</div>}<section className="ops-card" style={{maxWidth:680}}><h2>Room booking tax</h2><p className="subtitle" style={{marginBottom:18}}>This rate is applied to the room subtotal for new reservations. Existing bookings keep their saved totals.</p><form className="ops-form" action={saveTax}><label>Tax rate (%)<input name="tax_percent" type="number" min="0" max="100" step="0.01" defaultValue={rate} disabled={!canEdit} required/></label><div><b>Current setting</b><p style={{color:"var(--muted)"}}>{rate.toFixed(2)}% · {hotel.currency_code}</p></div>{canEdit&&<button className="ops-btn primary">Save tax rate</button>}</form></section></Shell>;
}