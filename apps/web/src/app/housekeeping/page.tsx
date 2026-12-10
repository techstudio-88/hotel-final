import {Shell} from "@/components/shell";
import {requireHotel} from "@/lib/hotel";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
async function saveRoom(fd:FormData){
 "use server";const {supabase}=await requireHotel();
 const {error}=await supabase.rpc("housekeeping_update_room",{p_room_id:String(fd.get("room_id")),p_status:String(fd.get("status")),p_note:String(fd.get("note")||"")||null});
 if(error)redirect("/housekeeping?error=1");revalidatePath("/housekeeping");revalidatePath("/rooms");redirect("/housekeeping?ok=1");
}
export default async function Housekeeping({searchParams}:{searchParams:Promise<{error?:string;ok?:string}>}){
 const sp=await searchParams,{supabase,hotel}=await requireHotel();
 const {data}=await supabase.from("rooms").select("id,room_number,floor_label,status,notes,room_types(name)").order("room_number");
 const statuses=["available","dirty","cleaning","maintenance","out_of_service"];
 return <Shell active="/housekeeping" title="Housekeeping" hotelName={hotel.name}>{sp.error&&<div className="flash err">Room status could not be changed. Occupied rooms cannot be marked ready or cleaned.</div>}{sp.ok&&<div className="flash ok">Room status updated.</div>}<section className="ops-card"><h2>Room cleaning board</h2><p className="subtitle">Update room readiness after cleaning or maintenance.</p>{!data?.length?<p>No rooms added yet.</p>:<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Room</th><th>Floor</th><th>Type</th><th>Status</th><th>Update</th></tr></thead><tbody>{data.map((r:any)=><tr key={r.id}><td data-label="Room">{r.room_number}</td><td data-label="Floor">{r.floor_label||"—"}</td><td data-label="Type">{r.room_types?.name||"—"}</td><td data-label="Status"><span className="badge">{r.status}</span></td><td data-label="Update"><form action={saveRoom} className="ops-actions"><input type="hidden" name="room_id" value={r.id}/><select name="status" defaultValue={r.status==="occupied"?"dirty":r.status}>{statuses.map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select><input name="note" placeholder="Note" defaultValue={r.notes||""}/><button className="ops-btn primary" disabled={r.status==="occupied"}>Save</button></form></td></tr>)}</tbody></table></div>}</section></Shell>;
}