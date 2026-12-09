import { createClient } from "@/lib/supabase/server";
import { Activity, ArrowUpRight, BedDouble, CalendarDays, CircleHelp, ClipboardList, CreditCard, Hotel, LayoutDashboard, Settings2, Users, Utensils, Sparkles } from "lucide-react";
import Link from "next/link";

const nav = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Reservations", icon: CalendarDays, href: "/reservations" },
  { label: "Rooms & inventory", icon: BedDouble, href: "/rooms" },
  { label: "Guests", icon: Users, href: "/guests" },
  { label: "Restaurant", icon: Utensils, href: "/restaurant" },
  { label: "Payments", icon: CreditCard, href: "/payments" },
  { label: "Tasks & operations", icon: ClipboardList, href: "/operations" }
];

async function getOverview() {
  const supabase = await createClient();
  if (!supabase) return { configured: false, user: null, reservations: 0, rooms: 0, guests: 0, arrivals: 0, hotelCount: 0 };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { configured: true, user: null, reservations: 0, rooms: 0, guests: 0, arrivals: 0, hotelCount: 0 };
  const [reservations, rooms, guests, arrivals, hotels] = await Promise.all([
    supabase.from("reservations").select("id", { count: "exact", head: true }),
    supabase.from("rooms").select("id", { count: "exact", head: true }),
    supabase.from("guests").select("id", { count: "exact", head: true }),
    supabase.from("reservations").select("id", { count: "exact", head: true }).eq("status", "confirmed").gte("check_in", new Date().toISOString().slice(0, 10)).lte("check_in", new Date(Date.now() + 86400000).toISOString().slice(0, 10)),
    supabase.from("hotels").select("id", { count: "exact", head: true })
  ]);
  return { configured: true, user, reservations: reservations.count ?? 0, rooms: rooms.count ?? 0, guests: guests.count ?? 0, arrivals: arrivals.count ?? 0, hotelCount: hotels.count ?? 0 };
}

export default async function Home() {
  const data = await getOverview();
  return (
    <main className="workspace">
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark">cw</span><span>codewax<span className="brand-dot">.</span><small>HOTEL OPERATIONS</small></span></Link>
        <div className="property-switch"><span className="property-icon"><Hotel size={17}/></span><span><b>Your property</b><small>Workspace setup</small></span><span className="chevron">⌄</span></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav>{nav.map((item, i) => <Link key={item.label} href={item.href} className={i === 0 ? "nav-link active" : "nav-link"}><item.icon size={17}/><span>{item.label}</span>{i === 1 && <i className="nav-count">0</i>}</Link>)}</nav>
        <div className="sidebar-bottom">
          <Link href="/settings" className="nav-link"><Settings2 size={17}/>Settings</Link>
          <Link href="/help" className="nav-link"><CircleHelp size={17}/>Help centre</Link>
          <div className="profile"><div className="avatar">CW</div><span><b>Workspace owner</b><small>Administrator</small></span><span className="more">···</span></div>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> Overview</div><div className="top-actions"><span className="live-dot"/>System status <button className="icon-button" aria-label="Activity"><Activity size={17}/></button><div className="avatar small-avatar">CW</div></div></header>
        <div className="content">
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> YOUR HOTEL, IN SYNC</div><h1>Good day. <span>Let’s make today seamless.</span></h1><p className="subtitle">Your operations overview, all in one place.</p></div><button className="date-button"><CalendarDays size={15}/> {new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</button></div>
          {!data.configured ? <div className="notice"><b>Connect your Supabase project to activate CodeWax.</b><p>Add the public Supabase URL and publishable key in Vercel environment variables. Then apply the database migration from <code>supabase/migrations</code>.</p></div> : !data.user ? <div className="notice"><b>Workspace sign-in is ready to connect.</b><p>Supabase credentials are present, but no signed-in user was found. Sign in with an account created by your property administrator.</p><Link className="notice-link" href="/login">Open sign in <ArrowUpRight size={14}/></Link></div> : data.user && data.hotelCount === 0 ? <div className="notice"><b>Set up your first hotel workspace.</b><p>Your account is signed in, but it is not linked to a property yet. Create the hotel workspace to begin adding rooms and reservations.</p><Link className="notice-link" href="/setup">Set up hotel <ArrowUpRight size={14}/></Link></div> : null}
          <div className="section-heading"><div><h2>Today at a glance</h2><p>Live totals from your hotel workspace</p></div><span className="updated">● LIVE DATA</span></div>
          <div className="metric-grid">
            <Metric icon={<CalendarDays size={18}/>} label="Reservations" value={data.configured && data.user ? String(data.reservations) : "—"} note="All recorded bookings" />
            <Metric icon={<BedDouble size={18}/>} label="Rooms" value={data.configured && data.user ? String(data.rooms) : "—"} note="Registered inventory" />
            <Metric icon={<Users size={18}/>} label="Guests" value={data.configured && data.user ? String(data.guests) : "—"} note="Guest profiles" />
            <Metric icon={<ArrowUpRight size={18}/>} label="Arrivals" value={data.configured && data.user ? String(data.arrivals) : "—"} note="Confirmed · next 24 hours" />
          </div>
          <div className="lower-grid">
            <section className="panel-card"><div className="panel-title"><div><h3>Reservation activity</h3><p>Your booking pulse</p></div><span className="muted-chip">OVERVIEW</span></div><div className="empty-state"><div className="empty-icon"><CalendarDays size={22}/></div><b>{data.user ? "Your booking timeline will appear here" : "Your booking timeline starts here"}</b><p>Once reservations are added, you’ll see arrivals, departures and booking trends in this space.</p></div></section>
            <section className="panel-card"><div className="panel-title"><div><h3>Quick actions</h3><p>Common front-desk tasks</p></div></div><div className="quick-list"><Quick icon={<CalendarDays size={17}/>} title="Create a reservation" desc="Add a new guest booking" href="/reservations/new"/><Quick icon={<BedDouble size={17}/>} title="Manage room inventory" desc="Room types, rooms and availability" href="/rooms"/><Quick icon={<Users size={17}/>} title="Add a guest" desc="Create a guest profile" href="/guests/new"/></div></section>
          </div>
          <footer>CODEWAX <span>·</span> Built for better hospitality <span className="footer-right">Migration workspace · Feature activation in progress</span></footer>
        </div>
      </section>
    </main>
  );
}

function Metric({icon,label,value,note}:{icon:React.ReactNode;label:string;value:string;note:string}) {
  return <article className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className="metric-arrow"><ArrowUpRight size={15}/></span></div><p>{label}</p><strong>{value}</strong><small>{note}</small></article>;
}
function Quick({icon,title,desc,href}:{icon:React.ReactNode;title:string;desc:string;href:string}) {
  return <Link href={href} className="quick-item"><span className="quick-icon">{icon}</span><span><b>{title}</b><small>{desc}</small></span><ArrowUpRight size={15}/></Link>;
}
