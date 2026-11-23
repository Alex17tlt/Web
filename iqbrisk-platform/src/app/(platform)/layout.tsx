import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireMember();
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

      <footer className="border-t border-line bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pt-8 pb-4 text-sm text-muted md:flex-row md:items-center">
          <span>
            {tc("support")}:{" "}
            <a href={`mailto:${config.supportEmail}`} className="font-semibold text-brand hover:underline">
              {config.supportEmail}
            </a>
          </span>
          <form action="/api/auth/logout" method="post">
            <button className="hover:text-ink">{tc("logout")}</button>
          </form>
          <nav className="flex flex-wrap gap-4">
            <a href={`${config.siteUrl}/terms-of-use`} target="_blank" rel="noopener" className="hover:text-ink">{tl("terms")}</a>
            <a href={`${config.siteUrl}/privacy-policy`} target="_blank" rel="noopener" className="hover:text-ink">{tl("privacy")}</a>
            <a href={`${config.siteUrl}/refund-policy`} target="_blank" rel="noopener" className="hover:text-ink">{tl("refund")}</a>
          </nav>
          <Link href="/account/cancel" className="text-muted-2 hover:text-ink md:ml-auto">
            {tc("cancelSubscription")}
          </Link>
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-muted-2">{tc("disclaimer")}</p>
      </footer>
    </div>
  );
}