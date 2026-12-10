import { createClient } from "@/lib/supabase/server";
import { ArrowUpRight, BedDouble, CalendarDays, Plus, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { Shell } from "@/components/shell";

async function getOverview() {
  const supabase = await createClient();
  const empty = { configured: !!supabase, user: null as { id: string } | null, reservations: 0, rooms: 0, guests: 0, arrivals: 0, hotelCount: 0, hotelName: "CodeWax" };
  if (!supabase) return empty;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return empty;
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [reservations, rooms, guests, arrivals, hotels] = await Promise.all([
    supabase.from("reservations").select("id", { count: "exact", head: true }),
    supabase.from("rooms").select("id", { count: "exact", head: true }),
    supabase.from("guests").select("id", { count: "exact", head: true }),
    supabase.from("reservations").select("id", { count: "exact", head: true }).eq("status", "confirmed").gte("check_in", today).lte("check_in", tomorrow),
    supabase.from("hotels").select("name").limit(1)
  ]);
  return { configured: true, user, reservations: reservations.count ?? 0, rooms: rooms.count ?? 0, guests: guests.count ?? 0, arrivals: arrivals.count ?? 0, hotelCount: hotels.data?.length ?? 0, hotelName: hotels.data?.[0]?.name ?? "CodeWax" };
}

export default async function Home() {
  const data = await getOverview();
  const live = data.configured && data.user && data.hotelCount > 0;
  return (
    <Shell active="/" title="Dashboard" hotelName={data.hotelName}>
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><Sparkles size={13} /> YOUR HOTEL, IN SYNC</div>
          <h1>Good day. <span>Let’s make today seamless.</span></h1>
          <p className="subtitle">Your operations overview, all in one place.</p>
        </div>
        <div className="welcome-actions"><Link className="primary-cta" href="/reservations/new"><Plus size={16} /> New booking</Link><span className="date-button"><CalendarDays size={15} /> {new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</span></div>
      </div>
      {!data.configured ? <div className="notice"><b>Connect your Supabase project to activate CodeWax.</b><p>Add the public Supabase URL and publishable key in Vercel environment variables.</p></div>
        : !data.user ? <div className="notice"><b>Please sign in to see your hotel.</b><p>Sign in with the account created for your property.</p><Link className="notice-link" href="/login">Sign in <ArrowUpRight size={14} /></Link></div>
        : data.hotelCount === 0 ? <div className="notice"><b>Set up your first hotel.</b><p>Your account is signed in but not linked to a property yet.</p><Link className="notice-link" href="/setup">Set up hotel <ArrowUpRight size={14} /></Link></div> : null}
      <div className="section-heading"><div><h2>Today at a glance</h2><p>Live totals from your hotel</p></div><span className="updated">{live ? "● LIVE DATA" : "● AWAITING SETUP"}</span></div>
      <div className="metric-grid">
        <Metric icon={<CalendarDays size={18} />} label="Bookings" value={live ? String(data.reservations) : "—"} note="All recorded bookings" />
        <Metric icon={<BedDouble size={18} />} label="Rooms" value={live ? String(data.rooms) : "—"} note="Registered inventory" />
        <Metric icon={<Users size={18} />} label="Guests" value={live ? String(data.guests) : "—"} note="Guest profiles" />
        <Metric icon={<ArrowUpRight size={18} />} label="Arrivals" value={live ? String(data.arrivals) : "—"} note="Confirmed · next 24 hours" />
      </div>
      <div className="lower-grid">
        <section className="panel-card"><div className="panel-title"><div><h3>Reservation activity</h3><p>Your booking pulse</p></div><span className="muted-chip">OVERVIEW</span></div>
          <div className="empty-state"><div className="empty-icon"><CalendarDays size={22} /></div><b>Your booking timeline appears here</b><p>Once bookings are added you’ll see arrivals, departures and trends.</p></div></section>
        <section className="panel-card"><div className="panel-title"><div><h3>Quick actions</h3><p>Common front-desk tasks</p></div></div>
          <div className="quick-list">
            <Quick icon={<CalendarDays size={17} />} title="Book now" desc="Create a new booking" href="/reservations/new" />
            <Quick icon={<BedDouble size={17} />} title="Manage rooms" desc="Room types, rooms and status" href="/rooms" />
            <Quick icon={<Users size={17} />} title="Add a guest" desc="Create a guest profile" href="/guests" />
          </div></section>
      </div>
      <footer>CODEWAX <span>·</span> Built for better hospitality <span className="footer-right">More modules are being added step by step</span></footer>
    </Shell>
  );
}

function Metric({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return <article className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className="metric-arrow"><ArrowUpRight size={15} /></span></div><p>{label}</p><strong>{value}</strong><small>{note}</small></article>;
}
function Quick({ icon, title, desc, href }: { icon: React.ReactNode; title: string; desc: string; href: string }) {
  return <Link href={href} className="quick-item"><span className="quick-icon">{icon}</span><span><b>{title}</b><small>{desc}</small></span><ArrowUpRight size={15} /></Link>;
}
