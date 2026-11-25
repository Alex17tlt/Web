import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { formatMoney } from "@/lib/format";

type Props = { searchParams: Promise<{ offer?: string }> };

export default async function CancelDonePage({ searchParams }: Props) {
  const { user, subscription } = await requireMember();
  const { offer } = await searchParams;
  const t = await getTranslations("cancel");
  const format = await getFormatter();

  if (offer === "1") {
    const locale = await getLocale();
    const currency = subscription.currency ?? config.pricing.currency;
    const monthly = formatMoney(config.cancelOffer.priceCents, currency, locale);
    const total = formatMoney(config.cancelOffer.priceCents * config.cancelOffer.months, currency, locale);
    return (
      <Panel
        title={t("offer.accepted")}
        lines={[t("offer.acceptedBody", { monthly, total, months: config.cancelOffer.months })]}
        cta={t("done.cta")}
      />
    );
  }

  if (subscription.status !== "canceling") redirect("/account");
  const date = format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" });

  return (
    <Panel
      title={t("done.title")}
      lines={[t("done.body", { date }), t("done.emailSent", { email: user.email })]}
      cta={t("done.cta")}
    />
  );
}

function Panel({ title, lines, cta }: { title: string; lines: string[]; cta: string }) {
  return (
    <div className="mx-auto max-w-xl">
      <div className="card card-glow p-8 text-center md:p-10">
        <span className="icon-tile mx-auto">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-extrabold">{title}</h1>
        {lines.map((line) => (
          <p key={line} className="mt-3 text-muted">
            {line}
          </p>
        ))}
        <Link href="/dashboard" className="btn btn-primary mt-8">
          {cta}
        </Link>
      </div>
    </div>
  );
}
