import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth/session";
import { requestLoginLink } from "./actions";

type Props = { searchParams: Promise<{ sent?: string; error?: string; pending?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  if (await getCurrentUser()) redirect("/dashboard");
  const sp = await searchParams;
  const t = await getTranslations("login");
  const notice = sp.sent ? t("sent") : sp.pending ? t("pending") : sp.error ? t("expired") : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Logo />
      <div className="card card-glow mt-8 w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
        {notice && <p className="notice mt-5">{notice}</p>}
        <form action={requestLoginLink} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-semibold">
              {t("emailLabel")}
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="input" />
          </div>
          <button className="btn btn-primary btn-block">{t("submit")}</button>
        </form>
      </div>
    </main>
  );
}