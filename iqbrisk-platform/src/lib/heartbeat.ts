import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { memberActivity } from "@/db/schema";
import { dayKey } from "@/lib/funnel";

/** Clients ping every 60s. A gap up to this long counts as continuous presence. */
export const MAX_CREDIT_SECONDS = 90;

/**
 * Credits the time since this member's previous heartbeat today.
 * The server decides the amount: a gap longer than MAX_CREDIT_SECONDS is a new visit and earns nothing,
 * so a client can never claim more time than actually elapsed.
 * Returns the seconds credited.
 */
export function recordHeartbeat(userId: string, now = new Date()): number {
  const day = dayKey(now);
  return db.transaction((tx) => {
    const row = tx
      .select()
      .from(memberActivity)
      .where(and(eq(memberActivity.userId, userId), eq(memberActivity.day, day)))
      .get();
    if (!row) {
      tx.insert(memberActivity).values({ id: crypto.randomUUID(), userId, day, seconds: 0, lastBeatAt: now }).run();
      return 0;
    }
    const gap = Math.round((now.getTime() - row.lastBeatAt.getTime()) / 1000);
    const credit = gap > 0 && gap <= MAX_CREDIT_SECONDS ? gap : 0;
    tx.update(memberActivity)
      .set({ seconds: row.seconds + credit, lastBeatAt: gap > 0 ? now : row.lastBeatAt })
      .where(eq(memberActivity.id, row.id))
      .run();
    return credit;
  });
}
