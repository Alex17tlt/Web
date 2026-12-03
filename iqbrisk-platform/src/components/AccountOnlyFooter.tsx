"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";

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

type IdentifiedUser = {
  id: string;
  email: string;
  username: string;
  locale: string;
};

let identifiedUserId: string | null = null;

export function PostHogIdentity({ user }: { user: IdentifiedUser | null }) {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.startsWith("/funnel")) {
      try {
        if (typeof posthog.stopSessionRecording === "function") {
          posthog.stopSessionRecording();
        }
      } catch {}
    }
  }, [pathname]);

  useEffect(() => {
    if (!user || identifiedUserId === user.id) return;

    if (identifiedUserId) posthog.reset();
    posthog.identify(user.id, {
      email: user.email,
      username: user.username,
      locale: user.locale,
    });
    identifiedUserId = user.id;
  }, [user]);

  return null;
}

export function PostHogLogoutForm({
  className,
  buttonClassName = "hover:text-ink",
  label,
}: {
  className?: string;
  buttonClassName?: string;
  label: string;
}) {
  return (
    <form
      action="/api/auth/logout"
      method="post"
      className={className}
      onSubmit={() => {
        posthog.reset();
        identifiedUserId = null;
      }}
    >
      <button className={buttonClassName}>{label}</button>
    </form>
  );
}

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
        <PostHogLogoutForm label={logout} />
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
