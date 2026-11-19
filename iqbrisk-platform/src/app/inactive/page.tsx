import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { getLatestSubscription, hasAccess } from "@/lib/queries";

export default async function InactivePage() {
  const user = await requireUser();
  const sub = getLatestSubscription(user.id);
  if (sub && hasAccess(sub)) redirect("/dashboard");

  const t = await getTranslations("inactive");
  const tc = await getTranslations("common");

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <h1 className="text-xl font-bold">{t("title")}</h1>
        <p className="mt-3 text-slate-600">{t("body", { email: config.supportEmail })}</p>
        <form action="/api/auth/logout" method="post" className="mt-6">
          <button className="text-sm text-slate-500 underline">{tc("logout")}</button>
        </form>
      </div>
    </main>
  );
}