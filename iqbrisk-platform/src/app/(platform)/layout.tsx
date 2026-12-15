import Link from "next/link";
import Script from "next/script";
import { getTranslations } from "next-intl/server";
import { AccountOnlyFooter, PostHogIdentity } from "@/components/AccountOnlyFooter";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TimezoneSync } from "@/components/TimezoneSync";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireMember();
  const t = await getTranslations("nav");
  const ta = await getTranslations("achievements");
  const tc = await getTranslations("common");
  const tl = await getTranslations("legal");

  const items = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/courses", label: t("courses") },
    { href: "/tests", label: t("tests") },
    { href: "/games", label: t("games") },
    { href: "/achievements", label: ta("title") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Script src="/heartbeat.js" strategy="afterInteractive" />
      <TimezoneSync known={user.timezone} />
      <PostHogIdentity user={{ id: user.id, email: user.email, username: user.username, locale: user.locale }} />
      <header className="site-header">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-4 px-5 md:gap-6">
          <Logo href="/dashboard" />
          <NavLinks items={items} className="hidden items-center gap-1 md:flex" />
          <div className="ml-auto flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/account"
              className="flex items-center gap-2.5 rounded-full border border-line bg-surface py-1 pr-3.5 pl-1 text-sm font-semibold transition hover:border-brand/40 hover:bg-surface-2 hover:shadow-soft md:pr-4"
            >
              <Avatar id={user.avatar} size={32} />
              <span className="max-w-[7rem] truncate sm:max-w-[9rem]">{user.username}</span>
            </Link>
          </div>
        </div>
        <NavLinks items={items} className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden" />
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:py-12">{children}</main>

      <AccountOnlyFooter
        supportLabel={tc("support")}
        supportEmail={config.supportEmail}
        logout={tc("logout")}
        terms={tl("terms")}
        privacy={tl("privacy")}
        refund={tl("refund")}
        disclaimer={tc("disclaimer")}
        siteUrl={config.siteUrl}
      />
    </div>
  );
}