"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendLoginEmail } from "@/lib/email";

export async function requestLoginLink(formData: FormData) {
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (email.success) {
    const user = db.select().from(users).where(eq(users.email, email.data)).get();
    if (user) {
      try {
        await sendLoginEmail(user);
      } catch (err) {
        console.error("[login] email failed", err);
      }
    }
  }
  // Same response whether or not the account exists (no email enumeration)
  redirect("/login?sent=1");
}