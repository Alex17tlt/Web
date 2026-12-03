"use client";

import { useState } from "react";
import posthog from "posthog-js";
import { CancelIntentModal } from "@/components/CancelIntentModal";

/** Opens the same cancellation email flow, from the membership card. */
export function CancelMembershipButton({ label, supportEmail }: { label: string; supportEmail: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          posthog.capture("cancellation_flow_started");
          setOpen(true);
        }}
        className="btn btn-secondary mt-5 w-full sm:w-auto"
      >
        {label}
      </button>
      {open && <CancelIntentModal supportEmail={supportEmail} onClose={() => setOpen(false)} />}
    </>
  );
}
