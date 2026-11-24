"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reportPurchases, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getLatestAttempt, getReportPurchase } from "@/lib/queries";

export async function markResultSeen() {
  const user = await getCurrentUser();
  if (!user || user.resultSeenAt) return;
  db.update(users).set({ resultSeenAt: new Date() }).where(eq(users.id, user.id)).run();
}

/** The report popup is once per purchase. Closing it is what counts, not downloading. */
export async function markReportCelebrated() {
  const user = await getCurrentUser();
  if (!user) return;
  const attempt = getLatestAttempt(user.id);
  if (!attempt) return;
  const purchase = getReportPurchase(attempt.id);
  if (!purchase || purchase.userId !== user.id || purchase.celebratedAt) return;
  db.update(reportPurchases).set({ celebratedAt: new Date() }).where(eq(reportPurchases.id, purchase.id)).run();
}