import { MetaPurchaseClient } from "./MetaPurchaseClient";
import { getAttemptFlow } from "@/lib/queries";
import { isTestStoredFlow, TEST_ANALYTICS_FLOW } from "@/lib/test-flows";

/** Fires one standard event on the page the buyer lands on after a successful charge. The pixel ID comes from META_PIXEL_ID or META_PIXEL_ID_ZHENYA at runtime. */
export function MetaPurchase(props: {
  value: number;
  currency: string;
  eventId: string;
  contentName: string;
  eventName?: "Purchase" | "StartTrial";
  attemptId?: string;
  pixelId?: string;
}) {
  let pixelId = props.pixelId;
  if (!pixelId && props.attemptId) {
    const flow = getAttemptFlow(props.attemptId);
    if (flow === TEST_ANALYTICS_FLOW || isTestStoredFlow(flow)) {
      pixelId = process.env.META_PIXEL_ID_ZHENYA || process.env.META_PIXEL_ID;
    }
  }
  pixelId = pixelId || process.env.META_PIXEL_ID;
  if (!pixelId) return null;
  return <MetaPurchaseClient pixelId={pixelId} {...props} />;
}
