import Link from "next/link";
import { ChevronDown, Hotel, LogOut, Menu } from "lucide-react";
import { signOutAction } from "@/app/auth/actions";
import { NAV } from "@/lib/nav";
import "@/app/ops.css";

export function Shell({ active, title, hotelName = "CodeWax", children }: { active: string; title: string; hotelName?: string; children: React.ReactNode }) {
  return (
    <div className="workspace">
      <input id="nav-toggle" type="checkbox" className="nav-toggle" aria-label="Open menu" />
      <label htmlFor="nav-toggle" className="nav-backdrop" aria-hidden="true" />
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark">cw</span><span>codewax<span className="brand-dot">.</span><small>HOTEL MANAGEMENT</small></span></Link>
        <div className="property-switch"><span className="property-icon"><Hotel size={17} /></span><span><b>{hotelName}</b><small>Active property</small></span></div>
        <nav className="side-nav" aria-label="Main">
          {NAV.map((g) => {
            const Icon = g.icon;
            if (!g.items) {
              return <Link key={g.label} href={g.href!} className={g.href === active ? "nav-link active" : "nav-link"}><Icon size={18} /><span>{g.label}</span></Link>;
            }
            const open = g.items.some((i) => i.href === active);
            return (
              <details key={g.label} open={open} className="nav-group">
                <summary className="nav-link"><Icon size={18} /><span>{g.label}</span><ChevronDown size={15} className="chev" /></summary>
                <div className="nav-sub-list">
                  {g.items.map((i) => (
                    <Link key={i.href} href={i.href} className={i.href === active ? "nav-sub active" : "nav-sub"}>
                      <span>{i.label}</span>{!i.ready && <em className="soon">soon</em>}
                    </Link>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
      </aside>
      <section className="main-panel">
        <header className="topbar">
          <label htmlFor="nav-toggle" className="menu-btn" aria-label="Open menu"><Menu size={22} /></label>
          <div className="breadcrumbs">Workspace <span>/</span> <b>{title}</b></div>
          <div className="top-actions"><span className="live-dot" /><span className="top-hotel">{hotelName}</span><div className="avatar small-avatar">CW</div><form action={signOutAction}><button className="top-logout" type="submit" aria-label="Sign out"><LogOut size={16}/><span>Sign out</span></button></form></div>
        </header>
        <div className="content">{children}</div>
      </section>
    </div>
  );
}
