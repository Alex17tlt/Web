"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isValidTimezone } from "@/lib/timezone";

/** Remembers the timezone the member's browser reports, so activity can later be read in their local time. */
export async function setTimezone(tz: string) {
  const user = await getCurrentUser();
  if (!user || !isValidTimezone(tz) || user.timezone === tz) return;
  db.update(users).set({ timezone: tz }).where(eq(users.id, user.id)).run();
}
