import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { CancelMembershipButton } from "@/components/CancelMembershipButton";
import { ThemeSelector } from "@/components/ThemeSelector";
import { LOCALES, type Locale } from "@/i18n/locales";
import { requireMember } from "@/lib/auth/session";
import { AVATARS } from "@/lib/avatars";
import { config, offerFor } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { openCardUpdate, updateLanguage, updateProfile, updateProgressEmails } from "./actions";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  pt: "Português",
  fr: "Français",
  de: "Deutsch",
  pl: "Polski",
  tr: "Türkçe",
  hu: "Magyar",
  ro: "Română",
  da: "Dansk",
  no: "Norsk",
  sv: "Svenska",
  hr: "Hrvatski",
  it: "Italiano",
  bg: "Български",
  el: "Ελληνικά",
  lv: "Latviešu",
  lt: "Lietuvių",
  sk: "Slovenčina",
  fi: "Suomi",
  cs: "Čeština",
  et: "Eesti",
  ja: "日本語",
};

const STATUS_BADGE: Record<string, string> = {
  trialing: "bg-brand-soft text-brand",
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  canceling: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  canceled: "bg-surface-3 text-muted",
  past_due: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
};

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

export default async function AccountPage({ searchParams }: Props) {
  const { user, subscription } = await requireMember();
  const sp = await searchParams;
  const t = await getTranslations("account");
  const tc = await getTranslations("common");
  const tcert = await getTranslations("certificate.account");
  const tb = await getTranslations("billing");
  const tpe = await getTranslations("progress");
  const format = await getFormatter();
  const locale = await getLocale();

  const currency = subscription.currency ?? config.pricing.currency;
  const price = formatMoney(offerFor(currency).monthlyCents, currency, locale);
  const date = format.dateTime(subscription.currentPeriodEnd, { dateStyle: "long" });
  const statusLine =
    subscription.status === "trialing"
      ? t("membership.trialEnds", { date, price })
      : subscription.status === "canceling"
        ? t("membership.accessUntil", { date })
        : subscription.status === "past_due"
          ? tb("pastDue")
          : t("membership.renews", { date });
  const canUpdateCard = !!subscription.providerCustomerId && subscription.status !== "canceled";
  const canCancel = subscription.status !== "canceling" && subscription.status !== "canceled";

  return (
    <div className="space-y-8">
      <div>
        <span className="eyebrow">{t("title")}</span>
        <h1 className="mt-4 text-3xl font-extrabold md:text-4xl">{user.username}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      {sp.saved && <p className="notice">{t("saved")}</p>}
      {sp.error === "username" && <p className="notice bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300">{t("errorUsername")}</p>}
      {sp.error === "certificateName" && <p className="notice bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300">{tcert("error")}</p>}
      {sp.error === "card" && (
        <p className="notice bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300">{tb("cardError", { email: config.supportEmail })}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Profile: avatar + username + certificate name */}
        <form action={updateProfile} className="card card-glow space-y-6 p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("profile.title")}</h2>

          <fieldset>
            <legend className="text-sm font-semibold">{t("profile.avatar")}</legend>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {AVATARS.map((a) => (
                <label key={a.id} className="cursor-pointer justify-self-center">
                  <input
                    type="radio"
                    name="avatar"
                    value={a.id}
                    defaultChecked={a.id === user.avatar}
                    className="peer sr-only"
                  />
                  <span className="flex rounded-full p-1 ring-2 ring-transparent transition peer-checked:ring-brand peer-focus-visible:ring-brand/40 hover:scale-105">
                    <Avatar id={a.id} size={44} />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="username" className="block text-sm font-semibold">
              {t("profile.username")}
            </label>
            <input
              id="username"
              name="username"
              defaultValue={user.username}
              required
              maxLength={24}
              autoComplete="nickname"
              className="input"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="certificateName" className="block text-sm font-semibold">
              {tcert("title")}
            </label>
            <input
              id="certificateName"
              name="certificateName"
              defaultValue={user.certificateName ?? ""}
              maxLength={60}
              autoComplete="name"
              placeholder={tcert("placeholder")}
              className="input"
            />
            <p className="text-sm text-muted">{tcert("hint")}</p>
          </div>

          <button className="btn btn-primary">{t("profile.save")}</button>
        </form>

        <div className="space-y-6">
          {/* Email (read-only) */}
          <section className="card p-6">
            <h2 className="text-lg font-bold">{t("email.title")}</h2>
            <p className="mt-3 font-semibold break-all">{user.email}</p>
            <p className="mt-1 text-sm text-muted">{t("email.hint")}</p>
          </section>

          {/* Language */}
          <section className="card p-6">
            <h2 className="text-lg font-bold">{t("language.title")}</h2>
            <form action={updateLanguage} className="mt-4 flex gap-3">
              <select name="locale" defaultValue={locale} aria-label={t("language.title")} className="input min-w-0">
                {LOCALES.map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_NAMES[l]}
                  </option>
                ))}
              </select>
              <button className="btn btn-secondary shrink-0">{t("language.save")}</button>
            </form>
          </section>

          {/* Monthly progress email */}
          <section className="card p-6">
            <h2 className="text-lg font-bold">{tpe("emailTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{tpe("emailBody")}</p>
            <form action={updateProgressEmails} className="mt-4 flex items-center gap-3">
              <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="progressEmails" defaultChecked={user.progressEmails} />
                {tpe("emailLabel")}
              </label>
              <button className="btn btn-secondary shrink-0">{tpe("emailSave")}</button>
            </form>
          </section>

          {/* Appearance / Theme */}
          <section className="card p-6">
            <h2 className="text-lg font-bold">{t("theme.title")}</h2>
            <div className="mt-4">
              <ThemeSelector
                labels={{
                  light: t("theme.light"),
                  dark: t("theme.dark"),
                  system: t("theme.system"),
                }}
              />
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Membership */}
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("membership.title")}</h2>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <p className="font-bold">{t("membership.plan")}</p>
              <p className="text-sm text-muted">{t("membership.price", { price })}</p>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STATUS_BADGE[subscription.status] ?? ""}`}>
              {t(`membership.status.${subscription.status}`)}
            </span>
          </div>
          <p className={`mt-4 text-sm ${subscription.status === "past_due" ? "font-semibold text-red-700" : "text-muted"}`}>
            {statusLine}
          </p>
          {canUpdateCard && (
            <form action={openCardUpdate} className="mt-5">
              <button className={`btn btn-sm ${subscription.status === "past_due" ? "btn-primary" : "btn-secondary"}`}>
                {tb("updateCard")}
              </button>
            </form>
          )}
          {canCancel && <CancelMembershipButton label={tc("cancelSubscription")} supportEmail={config.supportEmail} />}
        </section>

        {/* Support */}
        <section className="card p-6 md:p-8">
          <h2 className="text-lg font-bold">{t("support.title")}</h2>
          <p className="mt-3 text-muted">{t("support.body")}</p>
          <p className="mt-3 font-semibold">{config.supportEmail}</p>
          <a href={`mailto:${config.supportEmail}`} className="btn btn-secondary mt-5">
            {t("support.cta")}
          </a>
        </section>
      </div>
    </div>
  );
}
