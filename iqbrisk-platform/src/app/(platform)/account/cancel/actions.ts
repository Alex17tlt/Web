"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { cancellationEvents, cancellations, subscriptions } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import { CANCEL_REASONS } from "@/lib/cancel";
import { sendCancellationEmail, sendCancelInstructionsEmail } from "@/lib/email";
import { getPaymentProvider } from "@/lib/payments";
import { captureServerEvent } from "@/lib/posthog-server";
import { availableOffer } from "@/lib/retention";

const Input = z.object({
  reason: z.enum(CANCEL_REASONS).optional(),
  feedback: z.string().trim().max(2000).optional(),
  offerShown: z.boolean().optional(),
});

function parse(raw: unknown): z.infer<typeof Input> {
  const parsed = Input.safeParse(raw);
  return parsed.success ? parsed.data : {};
}

type Result = { error: true } | undefined;
type CancelAuditEvent = "email_requested" | "email_failed" | "canceled" | "confirm_failed" | "offer_accepted" | "offer_failed";

function errorDetail(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "unknown error");
  return msg.slice(0, 500);
}

/** Never throws: audit logging must not break cancellation or error reporting. */
function logCancelEvent(userId: string, subscriptionId: string | null, event: CancelAuditEvent, detail?: string | null) {
  try {
    db.insert(cancellationEvents)
      .values({
        id: crypto.randomUUID(),
        userId,
        subscriptionId,
        event,
        detail: detail ?? null,
      })
      .run();
  } catch (err) {
    console.error("[cancel] audit log failed", event, err);
  }
}

export async function confirmCancellation(raw: unknown): Promise<Result> {
  const { user, subscription } = await requireMember();
  const input = parse(raw);

  // Cancel every open subscription on this user, not just the newest row, so duplicates cannot keep billing.
  const openSubs = db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, user.id), inArray(subscriptions.status, ["trialing", "active", "past_due"])))
    .all();
  const targets = openSubs.some((s) => s.id === subscription.id) || subscription.status === "canceling"
    ? openSubs
    : [...openSubs, subscription];

  let anyFailed = false;
  let canceledCount = 0;
  let primaryReference: string | null = null;
  let primaryCanceledAt: Date | null = null;
  let primaryAccessUntil = subscription.currentPeriodEnd;

  for (const target of targets) {
    if (target.provider !== "fake" && !target.providerSubscriptionId) {
      console.error("[cancel] missing provider subscription id", target.id, target.provider);
      logCancelEvent(user.id, target.id, "confirm_failed", `missing_provider_subscription_id:${target.provider}`);
      anyFailed = true;
      continue;
    }

    try {
      if (target.providerSubscriptionId) {
        await getPaymentProvider(target.provider).cancelAtPeriodEnd(target.providerSubscriptionId);
      }
    } catch (err) {
      console.error("[cancel] provider error", target.id, err);
      logCancelEvent(user.id, target.id, "confirm_failed", errorDetail(err));
      anyFailed = true;
      continue;
    }

    const canceledAt = new Date();
    const reference = crypto.randomUUID();
    db.transaction((tx) => {
      tx.update(subscriptions).set({ status: "canceling", canceledAt }).where(eq(subscriptions.id, target.id)).run();
      tx.insert(cancellations)
        .values({
          id: reference,
          userId: user.id,
          subscriptionId: target.id,
          reason: input.reason ?? "none",
          suggestion: input.feedback || null,
          offerShown: input.offerShown ?? false,
          offerAccepted: false,
        })
        .run();
    });
    logCancelEvent(user.id, target.id, "canceled", input.reason ?? "none");
    canceledCount++;
    if (target.id === subscription.id || !primaryReference) {
      primaryReference = reference;
      primaryCanceledAt = canceledAt;
      primaryAccessUntil = target.currentPeriodEnd;
    }
  }

  if (canceledCount > 0) {
    await captureServerEvent({
      distinctId: user.id,
      event: "subscription_canceled",
      properties: {
        cancellation_reason: input.reason,
        retention_offer_shown: input.offerShown ?? false,
        subscription_count: canceledCount,
      },
    });
  }

  if (anyFailed) {
    revalidatePath("/", "layout");
    return { error: true };
  }

  if (primaryReference && primaryCanceledAt) {
    try {
      await sendCancellationEmail(user, { accessUntil: primaryAccessUntil, canceledAt: primaryCanceledAt, reference: primaryReference });
    } catch (err) {
      console.error("[cancel] email failed", err);
    }
  }

  revalidatePath("/", "layout");
  redirect("/account/cancel/done");
}

export async function acceptRetentionOffer(raw: unknown): Promise<Result> {
  const { user, subscription } = await requireMember();
  const offer = availableOffer(user.id);
  if (!offer || subscription.status === "canceling") redirect("/account");
  const input = parse(raw);

  if (subscription.provider !== "fake" && !subscription.providerSubscriptionId) {
    console.error("[cancel] offer missing provider subscription id", subscription.id, subscription.provider);
    logCancelEvent(user.id, subscription.id, "offer_failed", `missing_provider_subscription_id:${subscription.provider}`);
    return { error: true };
  }

  try {
    if (subscription.providerSubscriptionId) {
      await getPaymentProvider(subscription.provider).applyRetentionOffer(subscription.providerSubscriptionId, offer);
    }
  } catch (err) {
    console.error("[cancel] offer error", err);
    logCancelEvent(user.id, subscription.id, "offer_failed", errorDetail(err));
    return { error: true };
  }

  db.insert(cancellations)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      subscriptionId: subscription.id,
      reason: input.reason ?? "none",
      suggestion: input.feedback || null,
      offerShown: true,
      offerAccepted: true,
    })
    .run();
  logCancelEvent(user.id, subscription.id, "offer_accepted", input.reason ?? "none");

  await captureServerEvent({
    distinctId: user.id,
    event: "retention_offer_accepted",
    properties: { cancellation_reason: input.reason },
  });

  redirect("/account/cancel/done?offer=1");
}

/** Footer popup: email a login link to the cancellation screens. Does not cancel anything. */
export async function requestCancellationEmail(): Promise<{ status: "sent" | "already" | "error" }> {
  const { user, subscription } = await requireMember();
  if (subscription.status === "canceling" || subscription.status === "canceled") return { status: "already" };

  try {
    await sendCancelInstructionsEmail(user);
    logCancelEvent(user.id, subscription.id, "email_requested", "sent");
    return { status: "sent" };
  } catch (err) {
    console.error("[cancel] instructions email failed", err);
    logCancelEvent(user.id, subscription.id, "email_failed", errorDetail(err));
    return { status: "error" };
  }
}
