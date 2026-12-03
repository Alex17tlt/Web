import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { PostHogIdentity, PostHogLogoutForm } from "@/components/AccountOnlyFooter";
import { requireUser } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { getLatestAttempt, getLatestSubscription, getReportPurchase, hasAccess } from "@/lib/queries";

export default async function InactivePage() {
  const user = await requireUser();
  const sub = getLatestSubscription(user.id);
  if (sub && hasAccess(sub)) redirect("/dashboard");

  const t = await getTranslations("inactive");
  const tc = await getTranslations("common");
  const attempt = getLatestAttempt(user.id);
  const report = attempt ? getReportPurchase(attempt.id) : undefined;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <PostHogIdentity user={{ id: user.id, email: user.email, username: user.username, locale: user.locale }} />
      <Logo />
      <div className="card mt-8 w-full max-w-md p-8 text-center">
        <h1 className="text-xl font-extrabold">{t("title")}</h1>
        <p className="mt-3 text-muted">{t("body", { email: config.supportEmail })}</p>
        {report && attempt && (
          <a href={`/api/report/${attempt.id}`} className="btn btn-primary mt-6">
            {t("downloadReport")}
          </a>
        )}
        <PostHogLogoutForm
          className="mt-6"
          buttonClassName="btn btn-secondary btn-sm"
          label={tc("logout")}
        />
      </div>
    </main>
  );
}