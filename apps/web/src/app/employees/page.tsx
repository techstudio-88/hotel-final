import {Shell} from "@/components/shell";
import {requireHotel} from "@/lib/hotel";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
const roles=["manager","admin","front_desk","housekeeping","restaurant","finance","maintenance"];
async function addStaff(fd:FormData){
 "use server";const {supabase,hotelId}=await requireHotel();
 const {error}=await supabase.rpc("add_staff_by_email",{p_hotel_id:hotelId,p_email:String(fd.get("email")||"").trim().toLowerCase(),p_role:String(fd.get("role")||"front_desk")});
 if(error)redirect("/employees?error=1");revalidatePath("/employees");redirect("/employees?ok=1");
}
async function saveStaff(fd:FormData){
 "use server";const {supabase}=await requireHotel();
 const {error}=await supabase.rpc("update_staff_member",{p_member_id:String(fd.get("member_id")),p_role:String(fd.get("role")||"")||null,p_status:String(fd.get("status")||"")||null});
 if(error)redirect("/employees?error=1");revalidatePath("/employees");redirect("/employees?ok=1");
}
export default async function Employees({searchParams}:{searchParams:Promise<{error?:string;ok?:string}>}){
 const sp=await searchParams,{supabase,hotel,hotelId,role}=await requireHotel(),canManage=["owner","manager","admin"].includes(role);
 const {data,error}=await supabase.rpc("list_staff",{p_hotel_id:hotelId});
 return <Shell active="/employees" title="Employees" hotelName={hotel.name}>{sp.error&&<div className="flash err">Could not update the team. The email must already have a CodeWax account.</div>}{sp.ok&&<div className="flash ok">Team member saved.</div>}{canManage&&<form className="ops-card ops-form" action={addStaff}><h3 style={{gridColumn:"1/-1"}}>Add employee by account email</h3><label>Email<input name="email" type="email" required/></label><label>Role<select name="role">{roles.map(r=><option key={r} value={r}>{r.replaceAll("_"," ")}</option>)}</select></label><button className="ops-btn primary">Add employee</button><p style={{gridColumn:"1/-1",fontSize:12,color:"var(--muted)"}}>The person must sign up for CodeWax first. Owner access cannot be assigned here.</p></form>}<section className="ops-card"><h2>Team members</h2>{error?<p>Staff list unavailable.</p>:!data?.length?<p>No employees added yet.</p>:<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th>{canManage&&<th>Manage</th>}</tr></thead><tbody>{data.map((m:any)=><tr key={m.member_id}><td data-label="Name">{m.full_name||"—"}</td><td data-label="Email">{m.email}</td><td data-label="Role">{m.role}</td><td data-label="Status">{m.status}</td>{canManage&&<td data-label="Manage"><form action={saveStaff} className="ops-actions"><input type="hidden" name="member_id" value={m.member_id}/><select name="role" defaultValue={m.role} disabled={m.role==="owner"}>{roles.map(r=><option key={r} value={r}>{r}</option>)}</select><select name="status" defaultValue={m.status}><option value="active">active</option><option value="inactive">inactive</option></select><button className="ops-btn">Save</button></form></td>}</tr>)}</tbody></table></div>}</section></Shell>;
}