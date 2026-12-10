import {Shell} from "@/components/shell";
import {requireHotel,money} from "@/lib/hotel";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
async function addMenu(fd:FormData){
 "use server";const {supabase,hotelId}=await requireHotel();
 const name=String(fd.get("name")||"").trim(),price=Number(fd.get("price"));
 if(name.length<2||!Number.isFinite(price)||price<0)redirect("/restaurant?error=1");
 const {error}=await supabase.from("restaurant_menu_items").insert({hotel_id:hotelId,name,category:String(fd.get("category")||"General"),price});
 if(error)redirect("/restaurant?error=1");revalidatePath("/restaurant");redirect("/restaurant?ok=1");
}
async function makeOrder(fd:FormData){
 "use server";const {supabase,hotelId}=await requireHotel();
 const ids=fd.getAll("menu_item_id").map(String),qty=fd.getAll("quantity").map(Number);
 const items=ids.map((id,i)=>({menu_item_id:id,quantity:qty[i]})).filter(x=>x.quantity>0);
 if(!items.length)redirect("/restaurant?error=empty");
 const {error}=await supabase.rpc("create_restaurant_order",{p_hotel_id:hotelId,p_table_label:String(fd.get("table_label")||""),p_items:items});
 if(error)redirect("/restaurant?error=1");revalidatePath("/restaurant");redirect("/restaurant?ok=2");
}
async function setOrder(fd:FormData){
 "use server";const {supabase}=await requireHotel();
 const {error}=await supabase.from("restaurant_orders").update({status:String(fd.get("status"))}).eq("id",String(fd.get("id")));
 if(error)redirect("/restaurant?error=1");revalidatePath("/restaurant");redirect("/restaurant?ok=3");
}
export default async function Restaurant({searchParams}:{searchParams:Promise<{error?:string;ok?:string}>}){
 const sp=await searchParams,{supabase,hotel,role}=await requireHotel();
 const [{data:menu},{data:orders}]=await Promise.all([supabase.from("restaurant_menu_items").select("id,name,category,price,is_available").order("category"),supabase.from("restaurant_orders").select("id,order_number,table_label,status,grand_total,restaurant_order_items(item_name,quantity)").order("created_at",{ascending:false}).limit(50)]);
 const canManage=["owner","manager","admin","restaurant"].includes(role);
 return <Shell active="/restaurant" title="Restaurant" hotelName={hotel.name}>{sp.error&&<div className="flash err">Could not save. Check permissions and menu availability.</div>}{sp.ok&&<div className="flash ok">{sp.ok==="1"?"Menu item added.":sp.ok==="2"?"Restaurant order created.":"Order status updated."}</div>}
 {canManage&&<form action={addMenu} className="ops-card ops-form"><h3 style={{gridColumn:"1/-1"}}>Add menu item</h3><label>Item name<input name="name" required minLength={2}/></label><label>Category<input name="category" defaultValue="General"/></label><label>Price ({hotel.currency_code})<input name="price" type="number" min="0" step="0.01" required/></label><button className="ops-btn primary">Add menu item</button></form>}
 <form action={makeOrder} className="ops-card"><h2>Create restaurant order</h2><div className="ops-form"><label>Table / room reference<input name="table_label" placeholder="Table 4 / Room 203"/></label></div>{!menu?.filter((m:any)=>m.is_available).length?<p>No available menu items yet.</p>:<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Qty</th></tr></thead><tbody>{menu.filter((m:any)=>m.is_available).map((m:any)=><tr key={m.id}><td data-label="Item">{m.name}<input type="hidden" name="menu_item_id" value={m.id}/></td><td data-label="Category">{m.category}</td><td data-label="Price">{money(m.price,hotel.currency_code)}</td><td data-label="Qty"><input name="quantity" type="number" min="0" max="50" defaultValue="0" style={{maxWidth:90}}/></td></tr>)}</tbody></table></div>}<button className="ops-btn primary" style={{marginTop:14}}>Create order</button></form>
 <section className="ops-card"><h2>Recent orders</h2>{!orders?.length?<p>No restaurant orders yet.</p>:<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Order</th><th>Table</th><th>Items</th><th>Total</th><th>Status</th><th>Update</th></tr></thead><tbody>{orders.map((o:any)=><tr key={o.id}><td data-label="Order">{o.order_number}</td><td data-label="Table">{o.table_label||"—"}</td><td data-label="Items">{o.restaurant_order_items.map((i:any)=>i.item_name+" × "+i.quantity).join(", ")}</td><td data-label="Total">{money(o.grand_total,hotel.currency_code)}</td><td data-label="Status">{o.status}</td><td data-label="Update"><form action={setOrder} className="ops-actions"><input type="hidden" name="id" value={o.id}/><select name="status" defaultValue={o.status}><option value="open">Open</option><option value="preparing">Preparing</option><option value="served">Served</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option></select><button className="ops-btn">Save</button></form></td></tr>)}</tbody></table></div>}</section></Shell>;
}