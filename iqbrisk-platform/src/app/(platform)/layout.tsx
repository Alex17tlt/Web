import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { requireMember } from "@/lib/auth/session";
import { config } from "@/lib/config";

const NAV = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/courses", key: "courses" },
  { href: "/tests", key: "tests" },
  { href: "/games", key: "games" },
] as const;

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireMember();
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");

  const links = NAV.map((n) => (
    <Link key={n.href} href={n.href} className="whitespace-nowrap hover:text-indigo-600">
      {t(n.key)}
    </Link>
  ));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
          <Link href="/dashboard" className="text-lg font-bold text-indigo-600">
            IQBrisk
          </Link>
          <nav className="hidden gap-5 text-sm font-medium text-slate-600 sm:flex">{links}</nav>
          <Link href="/account" className="ml-auto flex items-center gap-2 text-sm font-medium">
            <Avatar id={user.avatar} size={32} />
            <span className="max-w-[10rem] truncate">{user.username}</span>
          </Link>
        </div>
        <nav className="flex gap-5 overflow-x-auto px-4 pb-3 text-sm font-medium text-slate-600 sm:hidden">{links}</nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-slate-500">
          <span>
            {tc("support")}:{" "}
            <a href={`mailto:${config.supportEmail}`} className="text-indigo-600 underline">
              {config.supportEmail}
            </a>
          </span>
          <form action="/api/auth/logout" method="post">
            <button className="underline">{tc("logout")}</button>
          </form>
          <Link href="/account/cancel" className="ml-auto underline">
            {tc("cancelSubscription")}
          </Link>
          <p className="w-full text-xs text-slate-400">{tc("disclaimer")}</p>
        </div>
      </footer>
    </div>
  );
}