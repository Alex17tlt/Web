import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cancellations } from "@/db/schema";
import { config } from "@/lib/config";

/** The counter-offer this user may see (null = skip the offer step). One accepted offer per user, ever. */
export function availableOffer(userId: string) {
  if (!config.cancelOffer) return null;
  const used = db
    .select({ id: cancellations.id })
    .from(cancellations)
    .where(and(eq(cancellations.userId, userId), eq(cancellations.offerAccepted, true)))
    .get();
  return used ? null : config.cancelOffer;
}
