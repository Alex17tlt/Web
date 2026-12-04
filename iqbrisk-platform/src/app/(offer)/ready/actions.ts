"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dashboardReturnPath, issueLoginCode, LOGIN_EMAIL_COOKIE, LOGIN_NEXT_COOKIE } from "@/lib/auth/login-codes";
import { ACCOUNT_COOKIE, accountCookieOptions, requireMember, SESSION_COOKIE } from "@/lib/auth/session";
import { sendLoginEmail } from "@/lib/email";

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60,
};

/** Leave the all-set screen: email a sign-in code, end the payment session, open the code step. */
export async function continueFromReady(formData: FormData) {
  const { user } = await requireMember();
  const next = dashboardReturnPath(String(formData.get("report") ?? ""), String(formData.get("fbclid") ?? ""));

  const code = issueLoginCode(user.id);
  if (code) {
    try {
      await sendLoginEmail(user, code, next);
    } catch (err) {
      console.error("[ready] login email failed", err);
    }
  }

  const store = await cookies();
  store.set(LOGIN_EMAIL_COOKIE, user.email, cookieBase);
  store.set(LOGIN_NEXT_COOKIE, next, cookieBase);
  store.set(ACCOUNT_COOKIE, "1", accountCookieOptions());
  store.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
  redirect("/login?sent=1");
}
