import { Shell } from "@/components/shell";
import { friendly, money, requireHotel } from "@/lib/hotel";
import { paymentAction, transitionAction } from "./actions";
import Link from "next/link";

type Row = {
  id: string; confirmation_code: string; status: string; check_in: string; check_out: string; grand_total: number; currency_code: string;
  guests: { first_name: string; last_name: string | null } | null;
  reservation_rooms: { rooms: { room_number: string } | null }[];
  payments: { amount: number; status: string }[];
};

export default async function Reservations({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase, hotel, role } = await requireHotel();
  const { data } = await supabase.from("reservations")
    .select("id, confirmation_code, status, check_in, check_out, grand_total, currency_code, guests(first_name,last_name), reservation_rooms(rooms(room_number)), payments(amount,status)")
    .order("check_in", { ascending: false }).limit(100);
  const rows = (data ?? []) as unknown as Row[];
  const canForce = ["owner", "manager", "admin"].includes(role);

  return (
    <Shell active="/reservations" title="Reservations" hotelName={hotel.name}>
      {sp.error && <div className="flash err">{friendly(sp.error)}</div>}
      {sp.ok && <div className="flash ok">{sp.ok}</div>}
      <div className="ops-card">
        <div className="ops-head">
          <h2>Reservations</h2><Link className="ops-btn primary" href="/reservations/new">New reservation</Link>
        </div>
        {rows.length === 0 ? <p>No reservations yet. Create the first booking to see it here.</p> : (
          <div className="ops-table-wrap"><table className="ops-table">
            <thead><tr><th>Code</th><th>Guest</th><th>Rooms</th><th>Stay</th><th>Status</th><th>Balance</th><th>Actions</th></tr></thead>
            <tbody>{rows.map((r) => {
              const paid = r.payments.filter((p) => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0);
              const bal = Number(r.grand_total) - paid;
              return (
                <tr key={r.id}>
                  <td data-label="Code">{r.confirmation_code}</td>
                  <td data-label="Guest">{r.guests?.first_name} {r.guests?.last_name}</td>
                  <td data-label="Rooms">{r.reservation_rooms.map((x) => x.rooms?.room_number).join(", ")}</td>
                  <td data-label="Stay">{r.check_in} → {r.check_out}</td>
                  <td data-label="Status"><span className="badge">{r.status.replace("_", " ")}</span></td>
                  <td data-label="Balance">{money(bal, r.currency_code)} <small>of {money(r.grand_total, r.currency_code)}</small></td>
                  <td data-label="Actions"><div className="ops-actions">
                    {["pending", "confirmed"].includes(r.status) && <>
                      <form action={transitionAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="intent" value="check_in" /><button className="ops-btn primary">Check in</button></form>
                      <form action={transitionAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="intent" value="cancel" /><button className="ops-btn danger">Cancel</button></form></>}
                    {r.status === "checked_in" && <form action={transitionAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="intent" value="check_out" /><button className="ops-btn primary">Check out</button>{canForce && bal > 0 && <button className="ops-btn danger" name="force" value="1" title="Manager override: leave balance unpaid">Check out with balance</button>}</form>}
                    {!["cancelled", "no_show"].includes(r.status) && bal > 0 && (
                      <form action={paymentAction}><input type="hidden" name="id" value={r.id} />
                        <input name="amount" type="number" min="1" step="0.01" defaultValue={bal} style={{ width: 90 }} aria-label="Payment amount" />
                        <select name="method" aria-label="Payment method"><option value="cash">Cash</option><option value="card">Card</option><option value="upi">UPI</option><option value="bank_transfer">Bank</option></select>
                        <button className="ops-btn">Take payment</button></form>)}
                  </div></td>
                </tr>);
            })}</tbody>
          </table></div>)}
      </div>
    </Shell>
  );
}
