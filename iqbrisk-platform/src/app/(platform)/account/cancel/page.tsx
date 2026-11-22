import { getFormatter } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { availableOffer } from "@/lib/retention";
import { CancelFlow } from "./CancelFlow";

export default async function CancelPage() {
  const { user, subscription } = await requireMember();
  if (subscription.status === "canceling") redirect("/account");
  const format = await getFormatter();

  return (
    <CancelFlow
      accessUntil={format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" })}
      offer={availableOffer(user.id)}
      supportEmail={config.supportEmail}
    />
  );
}
