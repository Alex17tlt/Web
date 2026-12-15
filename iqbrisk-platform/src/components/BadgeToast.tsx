"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { markAchievementsSeen } from "@/app/(platform)/achievements/actions";

type Props = { badges: { id: string; icon: string; name: string; xp: number }[] };

/** Celebrates badges unlocked since the member last looked (lessons, tests, or history on first visit). */
export function BadgeToast({ badges }: Props) {
  const t = useTranslations("achievements");
  const [open, setOpen] = useState(badges.length > 0);
  if (!open) return null;

  const close = () => {
    setOpen(false);
    void markAchievementsSeen();
  };
  const shown = badges.slice(0, 6);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-toast-title"
      onClick={close}
      className="iq-fade fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#101827]/55 p-4 backdrop-blur-sm"
    >
      <div onClick={(e) => e.stopPropagation()} className="iq-pop card w-full max-w-sm p-6 text-center">
        <h2 id="badge-toast-title" className="text-xl font-extrabold">
          {t("toastTitle", { count: badges.length })}
        </h2>
        <ul className="mt-5 flex flex-wrap justify-center gap-3">
          {shown.map((b) => (
            <li key={b.id} className="w-24 text-center">
              <span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-3xl">
                {b.icon}
              </span>
              <p className="mt-1.5 text-xs font-bold leading-tight">{b.name}</p>
              <p className="text-xs font-semibold text-accent">{t("xpReward", { xp: b.xp })}</p>
            </li>
          ))}
        </ul>
        {badges.length > shown.length && <p className="mt-3 text-sm text-muted">+{badges.length - shown.length}</p>}
        <Link href="/achievements" onClick={close} className="btn btn-primary btn-block mt-6">
          {t("toastSeeAll")}
        </Link>
        <button type="button" onClick={close} className="mt-3 block min-h-11 w-full text-center text-sm font-semibold text-muted">
          {t("toastClose")}
        </button>
      </div>
    </div>
  );
}
