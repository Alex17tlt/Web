import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { getLatestAttempt, getLatestSubscription, getReportPurchase } from "@/lib/queries";
import { buyReport } from "./actions";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function UpsellPage({ searchParams }: Props) {
  const { user } = await requireMember();
  const attempt = getLatestAttempt(user.id);
  if (!attempt || getReportPurchase(attempt.id)) redirect("/dashboard");

  const { error } = await searchParams;
  const t = await getTranslations("upsell");
  const sub = getLatestSubscription(user.id);
  const price = formatMoney(config.pricing.reportCents, sub?.currency ?? config.pricing.currency, user.locale);

  return (
    <div className="mx-auto max-w-lg">
      <span className="eyebrow">{t("eyebrow")}</span>
      <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{t("title")}</h1>
      <p className="mt-3 text-muted">{t("body")}</p>
      <div className="card mt-8 p-6 md:p-8">
        <p className="text-3xl font-extrabold">{price}</p>
        <p className="mt-2 text-sm text-muted">{t("priceNote")}</p>
        {error && <p className="notice mt-4 bg-red-50 text-red-800">{error === "1" ? t("error") : error}</p>}
        <form action={buyReport} className="mt-6">
          <button className="btn btn-primary btn-block">{t("buy", { price })}</button>
        </form>
        <Link href="/dashboard" className="mt-4 block text-center text-sm font-semibold text-muted hover:text-ink">
          {t("skip")}
        </Link>
      </div>
    </div>
  );
}
