import { MetaPurchaseClient } from "./MetaPurchaseClient";

/** Fires one standard event on the page the buyer lands on after a successful charge. The pixel ID comes from META_PIXEL_ID at runtime. */
export function MetaPurchase(props: {
  value: number;
  currency: string;
  eventId: string;
  contentName: string;
  eventName?: "Purchase" | "StartTrial";
}) {
  const pixelId = process.env.META_PIXEL_ID;
  if (!pixelId) return null;
  return <MetaPurchaseClient pixelId={pixelId} {...props} />;
}
