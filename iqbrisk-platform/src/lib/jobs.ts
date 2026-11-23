import { and, eq, gt, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions, users } from "@/db/schema";
import { config } from "@/lib/config";
import { sendTrialReminderEmail } from "@/lib/email";

/** Trialing subscriptions whose first charge is within the reminder window; each gets one email. */
export async function sendTrialReminders(now = new Date()) {
  const horizon = new Date(now.getTime() + config.reminders.trialHoursBefore * 3_600_000);
  const due = db
    .select({ sub: subscriptions, user: users })
    .from(subscriptions)
    .innerJoin(users, eq(users.id, subscriptions.userId))
    .where(
      and(
        eq(subscriptions.status, "trialing"), // canceled trials won't be charged: no reminder
        isNull(subscriptions.trialReminderSentAt),
        gt(subscriptions.currentPeriodEnd, now),
        lte(subscriptions.currentPeriodEnd, horizon),
      ),
    )
    .all();

  let sent = 0;
  for (const { sub, user } of due) {
    // Claim first so overlapping runs never send twice
    const claim = db
      .update(subscriptions)
      .set({ trialReminderSentAt: now })
      .where(and(eq(subscriptions.id, sub.id), isNull(subscriptions.trialReminderSentAt)))
      .run();
    if (claim.changes === 0) continue;

    try {
      await sendTrialReminderEmail(user, sub);
      sent++;
    } catch (err) {
      console.error("[jobs] trial reminder failed", sub.id, err);
      db.update(subscriptions).set({ trialReminderSentAt: null }).where(eq(subscriptions.id, sub.id)).run(); // retry next run
    }
  }
  return { due: due.length, sent };
}

export async function runScheduledJobs() {
  return { trialReminders: await sendTrialReminders() };
}
