import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Hotel, ArrowLeft } from "lucide-react";
import "./setup.css";

async function createHotel(formData: FormData) {
  "use server";
  const supabase = await createClient();
  if (!supabase) redirect("/setup?error=config");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || "").trim().toLowerCase();
  const { error } = await supabase.rpc("create_hotel_for_current_user", { _name: name, _slug: slug });
  if (error) redirect("/setup?error=invalid");
  redirect("/");
}

export default async function Setup({ searchParams }: { searchParams: Promise<{error?:string}> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  if (!supabase) return <main className="setup-wrap"><section className="setup-card"><h1>Connect Supabase first</h1><p>Environment variables are missing from this deployment.</p><Link href="/">Back to overview</Link></section></main>;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <main className="setup-wrap"><section className="setup-card"><Link className="setup-back" href="/"><ArrowLeft size={14}/> Back to overview</Link><div className="setup-icon"><Hotel size={22}/></div><div className="eyebrow">FIRST-TIME SETUP</div><h1>Create your hotel workspace</h1><p>Start with the property name. You can configure rooms, staff and operations after setup.</p>{error && <div className="setup-error">{error === "config" ? "Supabase is not configured." : "Please check the hotel name and URL slug. The slug must be unique and use lowercase letters, numbers and hyphens."}</div>}<form action={createHotel}><label htmlFor="name">Hotel / property name</label><input id="name" name="name" required minLength={2} maxLength={120} placeholder="The Grand Meridian"/><label htmlFor="slug">Workspace URL slug</label><input id="slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="grand-meridian"/><small>Unique identifier for your property workspace.</small><button type="submit">Create hotel workspace</button></form></section></main>;
}
