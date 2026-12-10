import { Shell } from "@/components/shell";
import { money, requireHotel } from "@/lib/hotel";
import { addRatePlan, toggleRatePlan } from "./actions";
export default async function RatePlans({searchParams}:{searchParams:Promise<{error?:string;ok?:string}>}){
 const sp=await searchParams;const {supabase,hotel}=await requireHotel();
 const [{data:types},{data:plans}]=await Promise.all([
  supabase.from("room_types").select("id,name").eq("is_active",true).order("name"),
  supabase.from("rate_plans").select("id,name,nightly_rate,currency_code,meal_plan,cancellation_policy,valid_from,valid_to,is_active,room_types(name)").order("created_at",{ascending:false})
 ]);
 return <Shell active="/rate-plans" title="Rate plans" hotelName={hotel.name}>
  {sp.error&&<div className="flash err">{sp.error}</div>}{sp.ok&&<div className="flash ok">{sp.ok}</div>}
  <div className="welcome-row"><div><div className="eyebrow">REVENUE & DISTRIBUTION</div><h1>Rate plans</h1><p className="subtitle">Manage nightly prices and meal inclusions by room type.</p></div><span className="muted-chip">{(plans??[]).length} plans</span></div>
  <form className="ops-card ops-form" action={addRatePlan}>
   <h3 style={{gridColumn:"1/-1"}}>Create rate plan</h3>
   <label>Plan name<input name="name" placeholder="Flexible · Breakfast included" required minLength={2}/></label>
   <label>Room type<select name="room_type_id" required defaultValue=""><option value="" disabled>Select room type</option>{(types??[]).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   <label>Nightly rate ({hotel.currency_code})<input name="nightly_rate" type="number" min="0" step="0.01" required/></label>
   <label>Meal plan<select name="meal_plan" defaultValue="room_only"><option value="room_only">Room only</option><option value="breakfast">Breakfast</option><option value="half_board">Half board</option><option value="full_board">Full board</option></select></label>
   <label>Valid from<input type="date" name="valid_from"/></label><label>Valid until<input type="date" name="valid_to"/></label>
   <label style={{gridColumn:"1/-1"}}>Cancellation policy<input name="cancellation_policy" placeholder="Free cancellation until 48 hours before arrival"/></label>
   <button className="ops-btn primary">Create rate plan</button>
  </form>
  <section className="ops-card"><div className="ops-head"><h3>All rate plans</h3><span className="muted-chip">Hotel currency · {hotel.currency_code}</span></div>
   {(plans??[]).length===0?<p>No rate plans yet. Create one above to define a sellable nightly price.</p>:<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Plan</th><th>Room type</th><th>Nightly</th><th>Meal</th><th>Validity</th><th>Status</th><th>Action</th></tr></thead><tbody>
    {(plans??[]).map(p=><tr key={p.id}><td data-label="Plan"><b>{p.name}</b><small style={{display:"block",color:"var(--muted)"}}>{p.cancellation_policy||"No cancellation note"}</small></td><td data-label="Room type">{(p.room_types as unknown as {name:string}|null)?.name||"—"}</td><td data-label="Nightly">{money(p.nightly_rate,p.currency_code)}</td><td data-label="Meal">{String(p.meal_plan).replaceAll("_"," ")}</td><td data-label="Validity">{p.valid_from||"Any"} → {p.valid_to||"Open"}</td><td data-label="Status"><span className="badge">{p.is_active?"Active":"Paused"}</span></td><td data-label="Action"><form action={toggleRatePlan}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="active" value={String(p.is_active)}/><button className="ops-btn">{p.is_active?"Pause":"Activate"}</button></form></td></tr>)}
   </tbody></table></div>}
  </section>
 </Shell>;
}
