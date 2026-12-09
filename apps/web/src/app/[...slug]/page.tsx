import Link from "next/link";
import "../coming.css";
import { ArrowLeft, Construction, Sparkles } from "lucide-react";

const names: Record<string,string> = {
  reservations: "Reservations",
  rooms: "Rooms & inventory",
  guests: "Guests",
  restaurant: "Restaurant",
  payments: "Payments",
  operations: "Tasks & operations",
  settings: "Settings",
  help: "Help centre"
};

export default async function NotMigrated({ params }: { params: Promise<{slug:string[]}> }) {
  const { slug } = await params;
  const section = slug[0] ?? "workspace";
  const title = names[section] ?? slug.map((part)=>part.replace(/-/g," ")).join(" / ");
  return <main className="coming-wrap"><section className="coming-card"><div className="coming-mark"><Construction size={24}/></div><div className="eyebrow"><Sparkles size={13}/> CODEWAX MIGRATION</div><h1>{title}</h1><p>This area is included in the migration roadmap. Its QloApps workflows are being mapped before the live Next.js version is enabled, so this page will not pretend that unfinished actions are working.</p><div className="coming-progress"><span/><span/><span/></div><small>PHASED FEATURE MIGRATION</small><Link href="/" className="back-link"><ArrowLeft size={15}/> Back to overview</Link></section></main>;
}
