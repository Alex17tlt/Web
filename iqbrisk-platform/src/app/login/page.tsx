import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requestLoginLink } from "./actions";

type Props = { searchParams: Promise<{ sent?: string; error?: string; pending?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  if (await getCurrentUser()) redirect("/dashboard");
  const sp = await searchParams;
  const t = await getTranslations("login");
  const notice = sp.sent ? t("sent") : sp.pending ? t("pending") : sp.error ? t("expired") : null;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <div className="mb-6 text-xl font-bold text-indigo-600">IQBrisk</div>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-sm text-slate-600">{t("subtitle")}</p>
        {notice && <p className="mt-4 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{notice}</p>}
        <form action={requestLoginLink} className="mt-6 space-y-3">
          <label htmlFor="email" className="block text-sm font-medium">
            {t("emailLabel")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
          />
          <button className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700">
            {t("submit")}
          </button>
        </form>
      </div>
    </main>
  );
}