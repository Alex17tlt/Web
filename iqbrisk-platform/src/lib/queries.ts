import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, reportPurchases, subscriptions, type Subscription } from "@/db/schema";

export function getLatestSubscription(userId: string) {
  return db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)
    .get();
}

/** past_due keeps access while Stripe retries the card; Stripe cancels when retries run out. */
export function hasAccess(sub: Subscription) {
  return ["trialing", "active", "canceling", "past_due"].includes(sub.status) && sub.currentPeriodEnd.getTime() > Date.now();
}

/** A detailed-report purchase that has not been refunded. */
export function getReportPurchase(attemptId: string) {
  return db
    .select()
    .from(reportPurchases)
    .where(and(eq(reportPurchases.attemptId, attemptId), isNull(reportPurchases.refundedAt)))
    .get();
}

export function getLatestAttempt(userId: string) {
  return db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, userId))
    .orderBy(desc(quizAttempts.createdAt))
    .limit(1)
    .get();
}
