"use client";

import { usePathname } from "next/navigation";

type Props = {
  supportLabel: string;
  supportEmail: string;
  logout: string;
  terms: string;
  privacy: string;
  refund: string;
  disclaimer: string;
  siteUrl: string;
};

/** Site footer is part of the account page only. */
export function AccountOnlyFooter({
  supportLabel,
  supportEmail,
  logout,
  terms,
  privacy,
  refund,
  disclaimer,
  siteUrl,
}: Props) {
  const pathname = usePathname();
  if (pathname !== "/account") return null;

  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pt-8 pb-4 text-sm text-muted md:flex-row md:items-center">
        <span>
          {supportLabel}:{" "}
          <a href={`mailto:${supportEmail}`} className="font-semibold text-brand hover:underline">
            {supportEmail}
          </a>
        </span>
        <form action="/api/auth/logout" method="post">
          <button className="hover:text-ink">{logout}</button>
        </form>
        <nav className="flex flex-wrap gap-4">
          <a href={`${siteUrl}/terms-of-use`} target="_blank" rel="noopener" className="hover:text-ink">
            {terms}
          </a>
          <a href={`${siteUrl}/privacy-policy`} target="_blank" rel="noopener" className="hover:text-ink">
            {privacy}
          </a>
          <a href={`${siteUrl}/refund-policy`} target="_blank" rel="noopener" className="hover:text-ink">
            {refund}
          </a>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-muted-2">{disclaimer}</p>
    </footer>
  );
}
