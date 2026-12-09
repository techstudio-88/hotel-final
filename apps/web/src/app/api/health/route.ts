import { NextResponse } from "next/server";

export async function GET() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return NextResponse.json({ app: "CodeWax", status: "ok", supabaseConfigured: configured, timestamp: new Date().toISOString() }, { status: 200 });
}
