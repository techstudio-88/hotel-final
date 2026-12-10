import { Shell } from "@/components/shell";
import { requireHotel } from "@/lib/hotel";
import { saveRoomFeatures } from "./actions";
export default async function Features({searchParams}:{searchParams:Promise<{error?:string;ok?:string}>}){
 const sp=await searchParams;const {supabase,hotel}=await requireHotel();
 const {data:types}=await supabase.from("room_types").select("id,name,code,amenities,is_active").order("name");
 return <Shell active="/features" title="Room features" hotelName={hotel.name}>
  {sp.error&&<div className="flash err">{sp.error}</div>}{sp.ok&&<div className="flash ok">{sp.ok}</div>}
  <div className="welcome-row"><div><div className="eyebrow">ROOM CATALOG</div><h1>Room features</h1><p className="subtitle">Maintain the amenities shown for each room type.</p></div><span className="muted-chip">{(types??[]).length} room types</span></div>
  {(types??[]).length===0?<section className="ops-card"><p>Create a room type first in <a href="/rooms">Rooms & inventory</a>, then add its features here.</p></section>:
   <div className="feature-grid">{(types??[]).map(t=><form key={t.id} className="ops-card feature-card" action={saveRoomFeatures}>
    <input type="hidden" name="id" value={t.id}/><div className="ops-head"><div><h3>{t.name}</h3><small style={{color:"var(--muted)"}}>{t.code||"Room type"} · {t.is_active?"Active":"Inactive"}</small></div><span className="muted-chip">{Array.isArray(t.amenities)?t.amenities.length:0} features</span></div>
    <label className="feature-label">Amenities, separated by commas<textarea name="amenities" rows={3} defaultValue={Array.isArray(t.amenities)?t.amenities.join(", "):""} placeholder="Wi-Fi, Air conditioning, Work desk, Mini bar"/></label>
    <p className="feature-hint">Examples: Wi-Fi, air conditioning, balcony, minibar, accessible bathroom.</p>
    <button className="ops-btn primary">Save features</button>
   </form>)}</div>}
 </Shell>;
}
