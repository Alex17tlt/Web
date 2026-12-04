import { z } from "zod";
import { db } from "@/db";
import { leads } from "@/db/schema";
import { appUrl } from "@/lib/config";
import { jsonError, jsonResponse, preflight } from "@/lib/cors";
import { countryFrom } from "@/lib/geo";
import { activeMember } from "@/lib/queries";

const Body = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  utm: z.record(z.string(), z.string().max(300)).optional(),
});

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(req, 400, "invalid_body", "Invalid email.");

  const { email, utm } = parsed.data;
  const tags = utm && Object.keys(utm).length ? utm : null;
  const country = countryFrom(req.headers);
  const now = new Date();
  const refresh: { updatedAt: Date; utm?: Record<string, string>; country?: string } = { updatedAt: now };
  if (tags) refresh.utm = tags;
  if (country) refresh.country = country;

  db.insert(leads)
    .values({ id: crypto.randomUUID(), email, utm: tags, country, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: leads.email, set: refresh })
    .run();

  const member = activeMember(email);
  if (member) {
    return jsonResponse(req, {
      ok: true,
      isMember: true,
      loginUrl: appUrl(`/login?existing=1&email=${encodeURIComponent(member.email)}`),
    });
  }

  return jsonResponse(req, { ok: true });
}
