import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AccountOnlyFooter } from "@/components/AccountOnlyFooter";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user, subscription } = await requireMember();
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");
  const tl = await getTranslations("legal");

  const items = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/courses", label: t("courses") },
    { href: "/tests", label: t("tests") },
    { href: "/games", label: t("games") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="site-header">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-6 px-5">
          <Logo href="/dashboard" />
          <NavLinks items={items} className="hidden items-center gap-1 md:flex" />
          <Link
            href="/account"
            className="ml-auto flex items-center gap-3 rounded-full border border-line bg-surface py-1 pr-4 pl-1 text-sm font-semibold transition hover:shadow-soft"
          >
            <Avatar id={user.avatar} size={32} />
            <span className="max-w-[9rem] truncate">{user.username}</span>
          </Link>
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
        cancel={subscription.status === "canceling" || subscription.status === "canceled" ? null : tc("cancelSubscription")}
        disclaimer={tc("disclaimer")}
        siteUrl={config.siteUrl}
      />
    </div>
  );
}