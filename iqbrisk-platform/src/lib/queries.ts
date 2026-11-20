import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, subscriptions, type Subscription } from "@/db/schema";

export function getLatestSubscription(userId: string) {
  return db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)
    .get();
}

export function hasAccess(sub: Subscription) {
  return ["trialing", "active", "canceling"].includes(sub.status) && sub.currentPeriodEnd.getTime() > Date.now();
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