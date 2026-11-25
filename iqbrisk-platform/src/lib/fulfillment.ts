import { eq } from "drizzle-orm";
import { db } from "@/db";
import { checkouts, quizAttempts, reportPurchases, subscriptions, users } from "@/db/schema";
import { defaultAvatarFor, defaultUsernameFor } from "@/lib/avatars";
import { sendReceiptEmail, sendReportPdfEmail, sendReportReceiptEmail, sendWelcomeEmail } from "@/lib/email";
import { renderReportPdf } from "@/lib/pdf/report";
import { buildReport } from "@/lib/report";
import { getPaymentProvider } from "@/lib/payments";

export type FulfillResult = { status: "not_found" } | { status: "unpaid" } | { status: "ok"; userId: string };

/**
 * Turns a paid checkout into: user + subscription + linked quiz attempt + 2 emails.
 * Idempotent: the webhook and the handoff redirect can both call it safely.
 */
export async function fulfillCheckout(checkoutId: string): Promise<FulfillResult> {
  const checkout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get();
  if (!checkout) return { status: "not_found" };
  if (checkout.kind === "report") return fulfillReport(checkoutId);
  if (checkout.status === "fulfilled" && checkout.userId) return { status: "ok", userId: checkout.userId };

  const payment = await getPaymentProvider(checkout.provider).verifyCheckout(checkout);
  if (!payment.paid) return { status: "unpaid" };
  const { customerId, subscriptionId, status, currentPeriodEnd } = payment;
  const amountCents = payment.amountCents ?? checkout.amountCents;
  const currency = (payment.currency ?? checkout.currency).toUpperCase();

  // better-sqlite3 transactions are synchronous: no `await` inside
  const outcome = db.transaction((tx) => {
    const fresh = tx.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get()!;
    if (fresh.status === "fulfilled" && fresh.userId) return { userId: fresh.userId, isNew: false };

    let user = tx.select().from(users).where(eq(users.email, fresh.email)).get();
    if (!user) {
      user = tx
        .insert(users)
        .values({
          id: crypto.randomUUID(),
          email: fresh.email,
          username: defaultUsernameFor(fresh.email),
          avatar: defaultAvatarFor(fresh.email),
          locale: fresh.locale,
        })
        .returning()
        .get();
    } else {
      // returning customer: show the result pop-up for the new attempt
      tx.update(users).set({ resultSeenAt: null }).where(eq(users.id, user.id)).run();
    }

    tx.insert(subscriptions)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        checkoutId: fresh.id,
        provider: fresh.provider,
        providerCustomerId: customerId,
        providerSubscriptionId: subscriptionId,
        status,
        currentPeriodEnd,
        currency,
      })
      .run();
    tx.update(quizAttempts).set({ userId: user.id }).where(eq(quizAttempts.id, fresh.attemptId)).run();
    tx.update(checkouts)
      .set({ status: "fulfilled", userId: user.id, fulfilledAt: new Date(), amountCents, currency })
      .where(eq(checkouts.id, fresh.id))
      .run();

    return { userId: user.id, isNew: true };
  });

  if (outcome.isNew) {
    const user = db.select().from(users).where(eq(users.id, outcome.userId)).get()!;
    const paidCheckout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get()!;
    const attempt = db.select().from(quizAttempts).where(eq(quizAttempts.id, checkout.attemptId)).get()!;
    try {
      await sendReceiptEmail(user, paidCheckout, currentPeriodEnd);
      await sendWelcomeEmail(user, attempt);
    } catch (err) {
      console.error("[fulfillment] email failed", err);
    }
  }

  return { status: "ok", userId: outcome.userId };
}

/** One-time detailed-report purchase. Does not create a subscription. */
async function fulfillReport(checkoutId: string): Promise<FulfillResult> {
  const checkout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get();
  if (!checkout) return { status: "not_found" };
  if (checkout.status === "fulfilled" && checkout.userId) return { status: "ok", userId: checkout.userId };

  const payment = await getPaymentProvider(checkout.provider).verifyCheckout(checkout);
  if (!payment.paid || !checkout.userId) return { status: "unpaid" };
  const amountCents = payment.amountCents ?? checkout.amountCents;
  const currency = (payment.currency ?? checkout.currency).toUpperCase();
  const userId = checkout.userId;

  let fulfilledNow = false;
  db.transaction((tx) => {
    const fresh = tx.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get()!;
    if (fresh.status === "fulfilled") return;
    const existing = tx.select().from(reportPurchases).where(eq(reportPurchases.checkoutId, fresh.id)).get();
    if (!existing) {
      tx.insert(reportPurchases)
        .values({
          id: crypto.randomUUID(),
          userId,
          attemptId: fresh.attemptId,
          checkoutId: fresh.id,
          providerPaymentId: payment.paymentIntentId ?? null,
          amountCents,
          currency,
        })
        .run();
    }
    tx.update(checkouts)
      .set({ status: "fulfilled", fulfilledAt: new Date(), amountCents, currency })
      .where(eq(checkouts.id, fresh.id))
      .run();
    fulfilledNow = true;
  });

  if (fulfilledNow) {
    const user = db.select().from(users).where(eq(users.id, userId)).get();
    const attempt = db.select().from(quizAttempts).where(eq(quizAttempts.id, checkout.attemptId)).get();
    const paidCheckout = db.select().from(checkouts).where(eq(checkouts.id, checkoutId)).get();
    if (user && attempt && paidCheckout) {
      try {
        await sendReportReceiptEmail(user, paidCheckout);
        const report = await buildReport(user, attempt);
        const pdf = await renderReportPdf(report);
        await sendReportPdfEmail(user, pdf, `IQBrisk-report-${report.code}.pdf`);
      } catch (err) {
        console.error("[fulfillment] report email failed", err);
      }
    }
  }

  return { status: "ok", userId };
}
