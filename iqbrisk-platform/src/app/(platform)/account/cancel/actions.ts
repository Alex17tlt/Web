"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { cancellations, subscriptions } from "@/db/schema";
import { requireMember } from "@/lib/auth/session";
import { CANCEL_REASONS } from "@/lib/cancel";
import { sendCancellationEmail, sendCancelInstructionsEmail } from "@/lib/email";
import { getPaymentProvider } from "@/lib/payments";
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

export async function confirmCancellation(raw: unknown): Promise<Result> {
  const { user, subscription } = await requireMember();
  const input = parse(raw);

  if (subscription.status !== "canceling") {
    try {
      if (subscription.providerSubscriptionId) {
        await getPaymentProvider(subscription.provider).cancelAtPeriodEnd(subscription.providerSubscriptionId);
      }
    } catch (err) {
      console.error("[cancel] provider error", err);
      return { error: true };
    }

    const canceledAt = new Date();
    const reference = crypto.randomUUID();
    db.transaction((tx) => {
      tx.update(subscriptions).set({ status: "canceling", canceledAt }).where(eq(subscriptions.id, subscription.id)).run();
      tx.insert(cancellations)
        .values({
          id: reference,
          userId: user.id,
          subscriptionId: subscription.id,
          reason: input.reason ?? "none",
          suggestion: input.feedback || null,
          offerShown: input.offerShown ?? false,
          offerAccepted: false,
        })
        .run();
    });

    try {
      await sendCancellationEmail(user, { accessUntil: subscription.currentPeriodEnd, canceledAt, reference });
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

  try {
    if (subscription.providerSubscriptionId) {
      await getPaymentProvider(subscription.provider).applyRetentionOffer(subscription.providerSubscriptionId, offer);
    }
  } catch (err) {
    console.error("[cancel] offer error", err);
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

  redirect("/account/cancel/done?offer=1");
}

/** Footer popup: email a login link to the cancellation screens. Does not cancel anything. */
export async function requestCancellationEmail(): Promise<{ status: "sent" | "already" | "error" }> {
  const { user, subscription } = await requireMember();
  if (subscription.status === "canceling" || subscription.status === "canceled") return { status: "already" };

  try {
    await sendCancelInstructionsEmail(user);
    return { status: "sent" };
  } catch (err) {
    console.error("[cancel] instructions email failed", err);
    return { status: "error" };
  }
}
