"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { consumeLoginCode, issueLoginCode, LOGIN_EMAIL_COOKIE, LOGIN_NEXT_COOKIE, readDashboardReturn } from "@/lib/auth/login-codes";
import { startSession } from "@/lib/auth/session";
import { sendLoginEmail } from "@/lib/email";

const Email = z.string().trim().toLowerCase().email().max(254);

// Not exported → allowed in a "use server" file
async function sendCode(email: string) {
  const user = db.select().from(users).where(eq(users.email, email)).get();
  if (!user) return; // same UI either way (no email enumeration)
  const code = issueLoginCode(user.id);
  if (!code) return; // rate-limited: stay silent (also prevents inbox flooding)
  try {
    await sendLoginEmail(user, code);
  } catch (err) {
    console.error("[login] email failed", err);
  }
}

async function rememberEmail(email: string) {
  (await cookies()).set(LOGIN_EMAIL_COOKIE, email, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
}

/** Step 1: email → send code + link, then show the code box. */
export async function requestLoginLink(formData: FormData) {
  const email = Email.safeParse(formData.get("email"));
  if (!email.success) redirect("/login");
  await sendCode(email.data);
  await rememberEmail(email.data);
  redirect("/login?sent=1");
}

/** Step 2: check the code and sign in. */
export async function verifyLoginCode(formData: FormData) {
  const store = await cookies();
  const email = store.get(LOGIN_EMAIL_COOKIE)?.value;
  if (!email) redirect("/login");

  const user = db.select().from(users).where(eq(users.email, email)).get();
  const ok = !!user && consumeLoginCode(user.id, String(formData.get("code") ?? ""));
  if (!user || !ok) redirect("/login?sent=1&error=code");

  store.delete(LOGIN_EMAIL_COOKIE);
  const next = readDashboardReturn(store.get(LOGIN_NEXT_COOKIE)?.value);
  store.delete(LOGIN_NEXT_COOKIE);
  await startSession(user);
  redirect(next ?? "/dashboard");
}

export async function resendLoginCode() {
  const email = (await cookies()).get(LOGIN_EMAIL_COOKIE)?.value;
  if (!email) redirect("/login");
  await sendCode(email);
  await rememberEmail(email); // refresh the 1h window
  redirect("/login?sent=1&resent=1");
}

export async function restartLogin() {
  const store = await cookies();
  store.delete(LOGIN_EMAIL_COOKIE);
  store.delete(LOGIN_NEXT_COOKIE);
  redirect("/login");
}