import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cancellations } from "@/db/schema";
import { config } from "@/lib/config";

/** Shown in every cancellation until the member accepts it once; never again after that. */
export function availableOffer(userId: string) {
  const used = db
    .select({ id: cancellations.id })
    .from(cancellations)
    .where(and(eq(cancellations.userId, userId), eq(cancellations.offerAccepted, true)))
    .get();
  return used ? null : config.cancelOffer;
}