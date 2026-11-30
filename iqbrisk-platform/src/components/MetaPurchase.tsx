"use client";

import { useEffect } from "react";

const PIXEL_ID = "2619855165180420";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

function loadPixel() {
  if (typeof window.fbq === "function") return;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
}

/** Fires one standard event on the page the buyer lands on after a successful charge. */
export function MetaPurchase({
  value,
  currency,
  eventId,
  contentName,
  eventName = "Purchase",
}: {
  value: number;
  currency: string;
  eventId: string;
  contentName: string;
  eventName?: "Purchase" | "StartTrial";
}) {
  useEffect(() => {
    loadPixel();
    window.fbq?.("init", PIXEL_ID);
    window.fbq?.("track", "PageView");
    window.fbq?.("track", eventName, { value, currency, content_name: contentName }, { eventID: eventId });
  }, [value, currency, eventId, contentName, eventName]);

  return null;
}
