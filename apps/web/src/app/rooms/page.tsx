import { Shell } from "@/components/shell";
import { money, requireHotel } from "@/lib/hotel";
import { addRoom, addRoomType, setRoomStatus } from "./actions";

const STATUSES = ["available", "occupied", "dirty", "cleaning", "maintenance", "out_of_service"];

export default async function Rooms({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, hotel } = await requireHotel();
  const [{ data: types }, { data: rooms }] = await Promise.all([
    supabase.from("room_types").select("id, name, code, base_rate, max_adults, max_children").order("name"),
    supabase.from("rooms").select("id, room_number, floor_label, status, room_types(name)").order("room_number")
  ]);
  return (
    <Shell active="/rooms" title="Rooms & inventory" hotelName={hotel.name}>
      {sp.error && <div className="flash err">{sp.error}</div>}
      {sp.ok && <div className="flash ok">{sp.ok}</div>}
      <form className="ops-card ops-form" action={addRoomType}>
        <h3 style={{ gridColumn: "1/-1" }}>Add room type</h3>
        <label>Name<input name="name" required minLength={2} /></label>
        <label>Code<input name="code" /></label>
        <label>Rate / night ({hotel.currency_code})<input name="base_rate" type="number" min={0} step="0.01" required /></label>
        <label>Max adults<input name="max_adults" type="number" min={1} defaultValue={2} /></label>
        <label>Max children<input name="max_children" type="number" min={0} defaultValue={0} /></label>
        <button className="ops-btn primary">Add room type</button>
      </form>
      {(types ?? []).length > 0 && <form className="ops-card ops-form" action={addRoom}>
        <h3 style={{ gridColumn: "1/-1" }}>Add room</h3>
        <label>Room number<input name="room_number" required /></label>
        <label>Floor<input name="floor_label" /></label>
        <label>Type<select name="room_type_id" required>{(types ?? []).map((t) => <option key={t.id} value={t.id}>{t.name} · {money(t.base_rate, hotel.currency_code)}</option>)}</select></label>
        <button className="ops-btn primary">Add room</button>
      </form>}
      <div className="ops-card"><h3>Rooms ({(rooms ?? []).length})</h3>
        {(rooms ?? []).length === 0 ? <p>No rooms yet. Add a room type, then add rooms.</p> :
          <div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Room</th><th>Type</th><th>Floor</th><th>Status</th></tr></thead><tbody>
            {(rooms ?? []).map((r) => (
              <tr key={r.id}><td data-label="Room">{r.room_number}</td><td data-label="Type">{(r.room_types as unknown as { name: string } | null)?.name}</td><td data-label="Floor">{r.floor_label}</td>
                <td data-label="Status"><form action={setRoomStatus} className="ops-actions"><input type="hidden" name="id" value={r.id} />
                  <select name="status" defaultValue={r.status}>{STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select>
                  <button className="ops-btn">Save</button></form></td></tr>))}
          </tbody></table></div>}
      </div>
    </Shell>
  );
}
