import { config } from "@/lib/config";

/** Counter-offer shown in every cancellation (business rule: always fires). */
export function availableOffer() {
  return config.cancelOffer;
}
