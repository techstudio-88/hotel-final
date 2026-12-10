import "./login.css";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
async function signIn(fd: FormData) {
  "use server";
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=setup");
  const { error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email") || ""), password: String(fd.get("password") || "") });
  if (error) redirect("/login?error=invalid");
  redirect("/");
}
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const {error}=await searchParams;
  return <main className="login-wrap"><section className="login-card"><Link href="/" className="brand login-brand"><span className="brand-mark">cw</span><span>codewax<span className="brand-dot">.</span><small>HOTEL OPERATIONS</small></span></Link><div className="eyebrow">WELCOME BACK</div><h1>Sign in to your workspace</h1><p className="subtitle">Access your hotel operations securely.</p>{error&&<div className="login-error">{error==="setup"?"Supabase environment variables are not configured yet.":error==="confirmation"?"Email confirmation could not be completed. Please try again.":"Sign-in failed. Check your email and password."}</div>}<form action={signIn}><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required autoComplete="email"/><label htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password"/><button type="submit">Continue to workspace</button></form><p className="login-foot">New to CodeWax? <Link href="/signup">Create an owner account</Link></p></section></main>;
}