import { Shell } from "@/components/shell";
import { friendly, money, requireHotel } from "@/lib/hotel";
import Link from "next/link";
import { createReservationAction } from "../actions";

export default async function NewReservation({ searchParams }: { searchParams: Promise<{ check_in?: string; check_out?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase, hotelId, hotel } = await requireHotel();
  const ready = sp.check_in && sp.check_out && sp.check_out > sp.check_in;
  const [{ data: guests }, avail] = await Promise.all([
    supabase.from("guests").select("id, first_name, last_name").order("first_name"),
    ready ? supabase.rpc("search_available_rooms", { p_hotel_id: hotelId, p_check_in: sp.check_in!, p_check_out: sp.check_out! }) : Promise.resolve({ data: [] as never[] })
  ]);
  const rooms = (avail.data ?? []) as { room_id: string; room_number: string; room_type_name: string; base_rate: number }[];

  return (
    <Shell active="/reservations" title="New reservation" hotelName={hotel.name}>
      {sp.error && <div className="flash err">{friendly(sp.error)}</div>}
      <form className="ops-card ops-form" method="get">
        <label>Check-in<input type="date" name="check_in" defaultValue={sp.check_in} required /></label>
        <label>Check-out<input type="date" name="check_out" defaultValue={sp.check_out} required /></label>
        <button className="ops-btn primary">Check availability</button>
      </form>
      {ready && (
        <form className="ops-card" action={createReservationAction}>
          <input type="hidden" name="check_in" value={sp.check_in} /><input type="hidden" name="check_out" value={sp.check_out} />
          <h3>Available rooms</h3>
          {rooms.length === 0 ? <p>No rooms are free for these dates.</p> : <div className="room-pick">{rooms.map((r) => (
            <label key={r.room_id}><input type="checkbox" name="room_id" value={r.room_id} /> {r.room_number} · {r.room_type_name} · {money(r.base_rate, hotel.currency_code)}/night</label>))}</div>}
          {rooms.length > 0 && <div className="ops-form" style={{ marginTop: 14 }}>
            <label>Guest<select name="guest_id" required><option value="">Select guest…</option>{(guests ?? []).map((g) => <option key={g.id} value={g.id}>{g.first_name} {g.last_name}</option>)}</select></label>
            <label>Adults<input type="number" name="adults" min={1} defaultValue={1} /></label>
            <label>Children<input type="number" name="children" min={0} defaultValue={0} /></label>
            <label>Special requests<input name="special_requests" /></label>
            <button className="ops-btn primary">Confirm reservation</button>
          </div>}
          {(guests ?? []).length === 0 && <p>Add a guest first on the <Link href="/guests">Guests</Link> page.</p>}
        </form>)}
    </Shell>
  );
}
