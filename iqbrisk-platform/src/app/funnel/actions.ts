"use server";

import { redirect } from "next/navigation";
import { analyticsSecretOk, grantFunnelAccess } from "@/lib/funnel-access";

export async function unlockFunnel(formData: FormData) {
  const given = String(formData.get("secret") ?? "");
  if (!analyticsSecretOk(given)) redirect("/funnel?error=1");
  await grantFunnelAccess();
  redirect("/funnel");
}
