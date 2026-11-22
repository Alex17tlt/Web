"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { LOCALE_COOKIE, normalizeLocale } from "@/i18n/locales";
import { requireUser } from "@/lib/auth/session";
import { isAvatarId } from "@/lib/avatars";
import { config } from "@/lib/config";

// Letters in any language (José, Müller), digits, spaces, . _ -
const USERNAME_RE = /^[\p{L}\p{N} ._-]{2,24}$/u;

export async function updateProfile(formData: FormData) {
  const user = await requireUser();
  const username = String(formData.get("username") ?? "").trim().replace(/\s+/g, " ");
  const avatar = String(formData.get("avatar") ?? "");

  if (!USERNAME_RE.test(username)) redirect("/account?error=username");

  db.update(users)
    .set({ username, avatar: isAvatarId(avatar) ? avatar : user.avatar })
    .where(eq(users.id, user.id))
    .run();

  revalidatePath("/", "layout"); // refreshes the avatar + name in the header
  redirect("/account?saved=1");
}

export async function updateLanguage(formData: FormData) {
  const user = await requireUser();
  const locale = normalizeLocale(String(formData.get("locale") ?? ""));

  if (locale) {
    db.update(users).set({ locale }).where(eq(users.id, user.id)).run(); // future emails use it too
    (await cookies()).set(LOCALE_COOKIE, locale, {
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: config.auth.sessionMaxAgeSeconds,
    });
  }

  revalidatePath("/", "layout");
  redirect("/account?saved=1");
}
