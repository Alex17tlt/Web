import { getCurrentUser } from "@/lib/auth/session";
import { recordHeartbeat } from "@/lib/heartbeat";
import { getLatestSubscription, hasAccess } from "@/lib/queries";

export const runtime = "nodejs";

/** Called every ~60s by public/heartbeat.js while a member is actively using the platform. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const sub = getLatestSubscription(user.id);
  if (!sub || !hasAccess(sub)) return new Response(null, { status: 403 });
  recordHeartbeat(user.id);
  return new Response(null, { status: 204 });
}
