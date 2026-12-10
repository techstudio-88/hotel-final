import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import "./login.css";
async function signUp(fd:FormData){
 "use server";
 const supabase=await createClient(); if(!supabase)redirect("/signup?error=config");
 const name=String(fd.get("name")||"").trim(),email=String(fd.get("email")||"").trim().toLowerCase(),password=String(fd.get("password")||"");
 if(name.length<2||password.length<10)redirect("/signup?error=validation");
 const origin=process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://"+process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000");
 const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:origin+"/auth/callback?next=/setup",data:{full_name:name}}});
 if(error)redirect("/signup?error=signup");
 if(data.session)redirect("/setup");
 redirect("/signup?sent=1");
}
export default async function Signup({searchParams}:{searchParams:Promise<{error?:string;sent?:string}>}){
 const sp=await searchParams;
 return <main className="login-wrap"><section className="login-card"><Link href="/" className="brand login-brand"><span className="brand-mark">cw</span><span>codewax<span className="brand-dot">.</span><small>HOTEL OPERATIONS</small></span></Link><div className="eyebrow">CREATE YOUR WORKSPACE</div><h1>Start with your account</h1><p className="subtitle">Create an owner account, then set up your hotel workspace.</p>
 {sp.error&&<div className="login-error">{sp.error==="config"?"Authentication is not configured.":sp.error==="validation"?"Enter your name and a password of at least 10 characters.":"We couldn't create the account. The email may already be registered."}</div>}
 {sp.sent==="1"?<div className="notice"><b>Check your email</b><p>Use the confirmation link to activate your account and continue hotel setup.</p></div>:<form action={signUp}><label htmlFor="name">Your name</label><input id="name" name="name" required minLength={2} autoComplete="name"/><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required autoComplete="email"/><label htmlFor="password">Password</label><input id="password" name="password" type="password" required minLength={10} autoComplete="new-password"/><small>Use at least 10 characters.</small><button type="submit">Create owner account</button></form>}
 <p className="login-foot">Already have an account? <Link href="/login">Sign in</Link></p></section></main>;
}