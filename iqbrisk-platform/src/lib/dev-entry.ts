import { createHash, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, subscriptions, users, type User } from "@/db/schema";
import { defaultAvatarFor } from "@/lib/avatars";
import { config } from "@/lib/config";
import { getLatestAttempt, getLatestSubscription, hasAccess } from "@/lib/queries";

/** Stable local member. Not a real customer, and no checkout row, so analytics stay unchanged. */
const DEV_EMAIL = "dev@iqbrisk.local";

const DEV_SCORES = {
  reasoning: 72,
  memory: 68,
  attention: 75,
  speed: 70,
  flexibility: 66,
};

/** True when DEV_CHECKOUT_SECRET is set and `given` is that exact value. */
export function devKeyOk(given: string | null) {
  const secret = config.devCheckoutSecret;
  if (!secret || !given) return false;
  const a = createHash("sha256").update(secret).digest();
  const b = createHash("sha256").update(given).digest();
  return timingSafeEqual(a, b);
}

/** Local development is open. Production needs the checkout secret. */
export function devEntryOpen(key: string | null) {
  return process.env.NODE_ENV !== "production" || devKeyOk(key);
}

/** Find or create the dev member, with a live subscription and a quiz result. */
export function ensureDevMember(): User {
  let user = db.select().from(users).where(eq(users.email, DEV_EMAIL)).get();
  if (!user) {
    user = db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        email: DEV_EMAIL,
        username: "Dev",
        avatar: defaultAvatarFor(DEV_EMAIL),
        locale: "en",
        resultSeenAt: new Date(),
        dashboardSeenAt: new Date(),
      })
      .returning()
      .get();
  }

  const subscription = getLatestSubscription(user.id);
  const periodEnd = new Date(Date.now() + 365 * 86_400_000);
  if (!subscription) {
    db.insert(subscriptions)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        provider: "fake",
        providerSubscriptionId: "dev",
        status: "active",
        currentPeriodEnd: periodEnd,
        currency: "USD",
      })
      .run();
  } else if (!hasAccess(subscription)) {
    db.update(subscriptions)
      .set({ status: "active", currentPeriodEnd: periodEnd })
      .where(eq(subscriptions.id, subscription.id))
      .run();
  }

  if (!getLatestAttempt(user.id)) {
    db.insert(quizAttempts)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        quizVersion: "default",
        answers: [{ questionId: "dev", answerId: "dev", timeMs: 1000 }],
        iqScore: 115,
        percentile: 84,
        domainScores: DEV_SCORES,
      })
      .run();
  }

  return user;
}
