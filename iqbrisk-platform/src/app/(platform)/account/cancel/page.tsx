import { getFormatter, getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { availableOffer } from "@/lib/retention";
import { CancelFlow } from "./CancelFlow";

export default async function CancelPage() {
  const { user, subscription } = await requireMember();
  if (subscription.status === "canceling") redirect("/account");
  const format = await getFormatter();
  const locale = await getLocale();
  const rawOffer = availableOffer(user.id);
  const currency = subscription.currency ?? config.pricing.currency;
  const offer = rawOffer
    ? {
        monthly: formatMoney(rawOffer.priceCents, currency, locale),
        total: formatMoney(rawOffer.priceCents * rawOffer.months, currency, locale),
        months: rawOffer.months,
      }
    : null;

  return (
    <CancelFlow
      accessUntil={format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" })}
      offer={offer}
      supportEmail={config.supportEmail}
    />
  );
}
