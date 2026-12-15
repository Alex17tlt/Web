"use client";

import { useEffect } from "react";
import { setTimezone } from "@/app/(platform)/timezone-actions";

/** Reports the browser's timezone once per browser session. Renders nothing. */
export function TimezoneSync({ known }: { known: string | null }) {
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!tz || tz === known || sessionStorage.getItem("iqb_tz") === tz) return;
      sessionStorage.setItem("iqb_tz", tz);
      void setTimezone(tz);
    } catch {
      // storage or Intl unavailable: skip, nothing depends on it
    }
  }, [known]);
  return null;
}
