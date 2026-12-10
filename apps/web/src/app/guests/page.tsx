import { Shell } from "@/components/shell";
import { requireHotel } from "@/lib/hotel";
import { addGuest } from "./actions";

export default async function Guests({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, hotel } = await requireHotel();
  const { data } = await supabase.from("guests").select("id, first_name, last_name, email, phone").order("created_at", { ascending: false }).limit(200);
  return (
    <Shell active="/guests" title="Guests" hotelName={hotel.name}>
      {sp.error && <div className="flash err">{sp.error}</div>}
      {sp.ok && <div className="flash ok">{sp.ok}</div>}
      <form className="ops-card ops-form" action={addGuest}>
        <h3 style={{ gridColumn: "1/-1" }}>Add guest</h3>
        <label>First name<input name="first_name" required /></label>
        <label>Last name<input name="last_name" /></label>
        <label>Email<input name="email" type="email" /></label>
        <label>Phone<input name="phone" type="tel" /></label>
        <button className="ops-btn primary">Add guest</button>
      </form>
      <div className="ops-card"><h3>Guest directory ({(data ?? []).length})</h3>
        {(data ?? []).length === 0 ? <p>No guests yet.</p> : <div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th></tr></thead><tbody>
          {(data ?? []).map((g) => <tr key={g.id}><td data-label="Name">{g.first_name} {g.last_name}</td><td data-label="Email">{g.email}</td><td data-label="Phone">{g.phone}</td></tr>)}</tbody></table></div>}
      </div>
    </Shell>
  );
}
