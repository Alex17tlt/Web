import { sql } from "drizzle-orm";
import { db } from "@/db";

/** For uptime monitors and the deploy script: app is up and the database answers. */
export function GET() {
  try {
    db.get(sql`select 1`);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}