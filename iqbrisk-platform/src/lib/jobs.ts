import { and, eq, gt, inArray, isNull, lt, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { memberActivity, subscriptions, users } from "@/db/schema";
import { syncRecentMetaSpend } from "@/lib/ad-spend-store";
import { config } from "@/lib/config";
import { sendProgressEmail, sendTrialReminderEmail } from "@/lib/email";
import { getProgress, hasRecentActivity } from "@/lib/progress";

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

const PROGRESS_EMAIL_EVERY_DAYS = 30;
const QUIET_AFTER_DAYS = 14;

/** Monthly progress email for members with access who haven't opted out. One per 30 days each. */
export async function sendProgressEmails(now = new Date()) {
  const cutoff = new Date(now.getTime() - PROGRESS_EMAIL_EVERY_DAYS * 86_400_000);
  const due = db
    .select({ sub: subscriptions, user: users })
    .from(subscriptions)
    .innerJoin(users, eq(users.id, subscriptions.userId))
    .where(
      and(
        inArray(subscriptions.status, ["trialing", "active"]),
        gt(subscriptions.currentPeriodEnd, now),
        eq(users.progressEmails, true),
        lt(users.createdAt, cutoff), // first email one month after joining
        or(isNull(users.progressEmailAt), lt(users.progressEmailAt, cutoff)),
      ),
    )
    .all();

  let sent = 0;
  const seen = new Set<string>();
  for (const { user } of due) {
    if (seen.has(user.id)) continue;
    seen.add(user.id);
    const claim = db
      .update(users)
      .set({ progressEmailAt: now })
      .where(and(eq(users.id, user.id), or(isNull(users.progressEmailAt), lt(users.progressEmailAt, cutoff))))
      .run();
    if (claim.changes === 0) continue;

    try {
      const progress = getProgress(user.id);
      const quiet = !hasRecentActivity(user.id, QUIET_AFTER_DAYS);
      await sendProgressEmail(user, progress, quiet || !progress.hasActivity ? "back" : "active");
      sent++;
    } catch (err) {
      console.error("[jobs] progress email failed", user.id, err);
      db.update(users).set({ progressEmailAt: user.progressEmailAt }).where(eq(users.id, user.id)).run(); // retry next run
    }
  }
  return { due: seen.size, sent };
}

/** Keeps member_activity bounded: rows whose day is older than 13 months are deleted. */
export function pruneMemberActivity(now = new Date()) {
  const cutoff = new Date(now.getTime());
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 13);
  const result = db.delete(memberActivity).where(lt(memberActivity.day, cutoff.toISOString().slice(0, 10))).run();
  return { pruned: result.changes };
}

export async function runScheduledJobs() {
  return {
    trialReminders: await sendTrialReminders(),
    progressEmails: await sendProgressEmails(),
    memberActivity: pruneMemberActivity(),
    adSpend: await syncRecentMetaSpend(),
  };
}
