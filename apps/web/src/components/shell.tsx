import Link from "next/link";
import { BedDouble, CalendarDays, ClipboardList, CreditCard, Hotel, LayoutDashboard, Settings2, Users, Utensils } from "lucide-react";
import "@/app/ops.css";

const nav = [
  { label: "Overview", icon: LayoutDashboard, href: "/" },
  { label: "Reservations", icon: CalendarDays, href: "/reservations" },
  { label: "Rooms & inventory", icon: BedDouble, href: "/rooms" },
  { label: "Guests", icon: Users, href: "/guests" },
  { label: "Restaurant", icon: Utensils, href: "/restaurant" },
  { label: "Payments", icon: CreditCard, href: "/payments" },
  { label: "Tasks & operations", icon: ClipboardList, href: "/operations" }
];

export function Shell({ active, title, hotelName, children }: { active: string; title: string; hotelName: string; children: React.ReactNode }) {
  return (
    <main className="workspace">
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark">cw</span><span>codewax<span className="brand-dot">.</span><small>HOTEL OPERATIONS</small></span></Link>
        <div className="property-switch"><span className="property-icon"><Hotel size={17} /></span><span><b>{hotelName}</b><small>Active property</small></span></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav>{nav.map((i) => <Link key={i.href} href={i.href} className={i.href === active ? "nav-link active" : "nav-link"}><i.icon size={17} /><span>{i.label}</span></Link>)}</nav>
        <div className="sidebar-bottom"><Link href="/settings" className="nav-link"><Settings2 size={17} />Settings</Link></div>
      </aside>
      <section className="main-panel">
        <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> {title}</div></header>
        <div className="content">{children}</div>
      </section>
    </main>
  );
}
