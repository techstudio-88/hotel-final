import { Shell } from "@/components/shell";
import { requireHotel } from "@/lib/hotel";
export default async function AuditLog(){
 const {supabase,hotel}=await requireHotel();
 const {data:events}=await supabase.from("audit_events").select("id,actor_id,action,entity_type,entity_id,details,created_at").order("created_at",{ascending:false}).limit(100);
 return <Shell active="/audit-log" title="Audit log" hotelName={hotel.name}>
  <div className="welcome-row"><div><div className="eyebrow">SECURITY & ACCOUNTABILITY</div><h1>Activity log</h1><p className="subtitle">A chronological record of operational changes in this property.</p></div><span className="muted-chip">Latest 100 events</span></div>
  <section className="ops-card"><div className="ops-head"><h3>Recent activity</h3><span className="muted-chip">{(events??[]).length} events</span></div>
   {(events??[]).length===0?<div className="empty-state"><b>No activity recorded yet</b><p>Important actions will appear here as your team uses CodeWax.</p></div>:<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>When</th><th>Action</th><th>Record</th><th>Actor</th><th>Details</th></tr></thead><tbody>
    {(events??[]).map(e=><tr key={e.id}><td data-label="When">{new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date(e.created_at))}</td><td data-label="Action"><b>{e.action.replaceAll("_"," ")}</b></td><td data-label="Record">{e.entity_type}{e.entity_id?" · "+e.entity_id:""}</td><td data-label="Actor">{e.actor_id?e.actor_id.slice(0,8)+"…":"System"}</td><td data-label="Details"><code>{JSON.stringify(e.details??{})}</code></td></tr>)}
   </tbody></table></div>}
  </section>
 </Shell>;
}
