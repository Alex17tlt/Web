"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export async function markResultSeen() {
  const user = await getCurrentUser();
  if (!user || user.resultSeenAt) return;
  db.update(users).set({ resultSeenAt: new Date() }).where(eq(users.id, user.id)).run();
}