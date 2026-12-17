import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, quizAttempts, reportPurchases, subscriptions, users, type Subscription } from "@/db/schema";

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

export function activeMember(email: string) {
  const user = db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, email)).get();
  const sub = user ? getLatestSubscription(user.id) : undefined;
  return user && sub && hasAccess(sub) ? user : null;
}

/** A detailed-report purchase that has not been refunded. */
export function getReportPurchase(attemptId: string) {
  return db
    .select()
    .from(reportPurchases)
    .where(and(eq(reportPurchases.attemptId, attemptId), isNull(reportPurchases.refundedAt)))
    .get();
}

/** A checkout this member already paid for. Used to fire one Meta Purchase for that charge. */
export function getPaidCheckout(id: string, userId: string, kind: "subscription" | "report") {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined;
  const row = db
    .select()
    .from(checkouts)
    .where(and(eq(checkouts.id, id), eq(checkouts.userId, userId), eq(checkouts.kind, kind)))
    .get();
  if (!row || row.status === "pending") return undefined;
  return row;
}

/** Quiz browser id from this member's latest checkout that came through the funnel. */
export function getFunnelSessionForUser(userId: string) {
  return (
    db
      .select({ funnelSessionId: checkouts.funnelSessionId })
      .from(checkouts)
      .where(and(eq(checkouts.userId, userId), isNotNull(checkouts.funnelSessionId)))
      .orderBy(desc(checkouts.createdAt))
      .limit(1)
      .get()?.funnelSessionId ?? null
  );
}

/** Country (ISO code) from the member's most recent checkout that recorded one. */
export function getUserCountry(userId: string) {
  return (
    db
      .select({ country: checkouts.country })
      .from(checkouts)
      .where(and(eq(checkouts.userId, userId), isNotNull(checkouts.country)))
      .orderBy(desc(checkouts.createdAt))
      .limit(1)
      .get()?.country ?? null
  );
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

/** Returns the flow name (quizVersion) recorded for an attempt. */
export function getAttemptFlow(attemptId: string | null | undefined) {
  if (!attemptId) return undefined;
  return db
    .select({ quizVersion: quizAttempts.quizVersion })
    .from(quizAttempts)
    .where(eq(quizAttempts.id, attemptId))
    .get()?.quizVersion;
}
