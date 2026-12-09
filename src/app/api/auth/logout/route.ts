import { NextResponse } from "next/server";
import { buildLogoutCookieConfig } from "@/lib/session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(buildLogoutCookieConfig());
  return response;
}
