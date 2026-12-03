"use client";

import { useState } from "react";
import posthog from "posthog-js";

type Props = { url: string; text: string; label: string; copiedLabel: string; className?: string };

/** Native share sheet on phones, copy-to-clipboard elsewhere. */
export function ShareButton({ url, text, label, copiedLabel, className = "btn btn-secondary" }: Props) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "IQBrisk", text, url });
        posthog.capture("certificate_shared", { share_method: "native" });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    posthog.capture("certificate_shared", { share_method: "clipboard" });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" onClick={share} className={className}>
      {copied ? copiedLabel : label}
    </button>
  );
}