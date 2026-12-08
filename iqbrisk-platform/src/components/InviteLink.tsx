"use client";

import { useState } from "react";

/** Read-only link with a copy button. */
export function InviteLink({ url, display, copyLabel, copiedLabel }: { url: string; display: string; copyLabel: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the link is still visible to select by hand */
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
      <span className="min-w-0 truncate font-medium select-all">{display}</span>
      <button type="button" onClick={copy} className="shrink-0 text-sm font-bold text-brand hover:underline">
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
