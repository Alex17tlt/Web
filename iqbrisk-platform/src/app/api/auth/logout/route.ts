import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { appUrl } from "@/lib/config";

export async function POST() {
  const res = NextResponse.redirect(appUrl("/login"), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}