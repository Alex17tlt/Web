"use server";

import { markBadgesSeen } from "@/lib/achievements-db";
import { getCurrentUser } from "@/lib/auth/session";

/** Called once the member has seen the unlock celebration. */
export async function markAchievementsSeen() {
  const user = await getCurrentUser();
  if (!user) return;
  markBadgesSeen(user.id);
}
