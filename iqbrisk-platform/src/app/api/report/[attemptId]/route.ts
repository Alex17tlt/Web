import { requireUser } from "@/lib/auth/session";
import { getOwnedAttempt } from "@/lib/certificate";
import { PACK_FILENAME, readBrainBoosterPack } from "@/lib/pack";
import { getReportPurchase } from "@/lib/queries";

type Ctx = { params: Promise<{ attemptId: string }> };

/** The Brain Booster Pack is a one-time purchase. Membership is not required, so it survives cancellation. */
export async function GET(_req: Request, { params }: Ctx) {
  const user = await requireUser();
  const { attemptId } = await params;
  const attempt = getOwnedAttempt(user.id, attemptId);
  if (!attempt || !getReportPurchase(attempt.id)) return new Response("Not found", { status: 404 });

  const pack = await readBrainBoosterPack();
  if (!pack) return new Response("The Brain Booster Pack is not available yet.", { status: 404 });

  return new Response(new Uint8Array(pack), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${PACK_FILENAME}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
