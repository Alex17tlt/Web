import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Logo } from "@/components/Logo";
import { LOGIN_EMAIL_COOKIE } from "@/lib/auth/login-codes";
import { getCurrentUser } from "@/lib/auth/session";
import { requestLoginLink, resendLoginCode, restartLogin, verifyLoginCode } from "./actions";

const EmailParam = z.string().trim().toLowerCase().email().max(254);

type Props = {
  searchParams: Promise<{ sent?: string; resent?: string; error?: string; pending?: string; existing?: string; email?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const sp = await searchParams;
  if (await getCurrentUser()) redirect(sp.existing ? "/dashboard?existing=1" : "/dashboard");
  const pendingEmail = sp.sent ? (await cookies()).get(LOGIN_EMAIL_COOKIE)?.value : undefined;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Logo />
      <div className="card card-glow mt-8 w-full max-w-md p-8">
        {pendingEmail ? (
          <CodeStep email={pendingEmail} invalid={sp.error === "code"} resent={!!sp.resent} />
        ) : (
          <EmailStep
            pending={!!sp.pending}
            expired={!!sp.error}
            existing={!!sp.existing}
            email={sp.existing ? EmailParam.safeParse(sp.email).data : undefined}
          />
        )}
      </div>
    </main>
  );
}

async function EmailStep({
  pending,
  expired,
  existing,
  email,
}: {
  pending: boolean;
  expired: boolean;
  existing: boolean;
  email?: string;
}) {
  const t = await getTranslations("login");
  const tc = await getTranslations("loginCode");
  const notice = existing ? tc("existing") : pending ? t("pending") : expired ? t("expired") : null;

  return (
    <>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>
      {notice && <p className="notice mt-5">{notice}</p>}
      <form action={requestLoginLink} className="mt-6 space-y-4">
        <div className="space-y-2">
          <label htmlFor="email" className="block text-sm font-semibold">
            {t("emailLabel")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={email}
            className="input"
          />
        </div>
        <button className="btn btn-primary btn-block">{t("submit")}</button>
      </form>
    </>
  );
}

async function CodeStep({ email, invalid, resent }: { email: string; invalid: boolean; resent: boolean }) {
  const t = await getTranslations("loginCode");

  return (
    <>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <p className="mt-2 break-words text-muted">{t("subtitle", { email })}</p>
      {invalid && <p className="notice mt-5 bg-red-50 text-red-800">{t("invalid")}</p>}
      {resent && !invalid && <p className="notice mt-5">{t("resent")}</p>}

      <form action={verifyLoginCode} className="mt-6 space-y-4">
        <div className="space-y-2">
          <label htmlFor="code" className="block text-sm font-semibold">
            {t("codeLabel")}
          </label>
          <input
            id="code"
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={9}
            placeholder="123456"
            className="input text-center text-2xl font-bold tracking-[0.4em] tabular-nums"
          />
        </div>
        <button className="btn btn-primary btn-block">{t("submit")}</button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <form action={resendLoginCode}>
          <button className="font-semibold text-brand hover:underline">{t("resend")}</button>
        </form>
        <form action={restartLogin}>
          <button className="font-semibold text-muted hover:text-ink">{t("changeEmail")}</button>
        </form>
      </div>
    </>
  );
}