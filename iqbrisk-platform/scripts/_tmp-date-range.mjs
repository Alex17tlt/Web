import Database from "better-sqlite3";
import { and, count, gte, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());
const funnelEvents = sqliteTable("funnel_events", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  step: text("step").notNull(),
  value: integer("value"),
  createdAt: createdAt(),
});

const file = path.join(os.tmpdir(), `funnel-date-${Date.now()}.db`);
const sqlite = new Database(file);
sqlite.exec(`CREATE TABLE funnel_events (
  id text PRIMARY KEY,
  session_id text NOT NULL,
  step text NOT NULL,
  value integer,
  created_at integer NOT NULL
)`);
const db = drizzle(sqlite);

const nov30 = new Date(Date.UTC(2026, 10, 30, 12, 48, 0));
const nov29late = new Date(Date.UTC(2026, 10, 29, 22, 30, 0));
const dec1early = new Date(Date.UTC(2026, 11, 1, 0, 30, 0));
db.insert(funnelEvents).values({ id: "a", sessionId: "s1", step: "trial", createdAt: nov30 }).run();
db.insert(funnelEvents).values({ id: "b", sessionId: "s1", step: "upsell", createdAt: nov30 }).run();
db.insert(funnelEvents).values({ id: "c", sessionId: "s2", step: "trial", createdAt: nov29late }).run();
db.insert(funnelEvents).values({ id: "d", sessionId: "s3", step: "trial", createdAt: dec1early }).run();
db.insert(funnelEvents).values({ id: "e", sessionId: "s4", step: "trial" }).run();

const raw = sqlite.prepare("SELECT id, step, created_at FROM funnel_events ORDER BY id").all();
console.log("raw", raw);
console.log("default row iso", new Date(raw.find((r) => r.id === "e").created_at).toISOString());

const since = new Date(Date.UTC(2026, 10, 30));
const until = new Date(Date.UTC(2026, 11, 1));
const query = db
  .select({ step: funnelEvents.step, people: count() })
  .from(funnelEvents)
  .where(and(gte(funnelEvents.createdAt, since), lt(funnelEvents.createdAt, until)))
  .groupBy(funnelEvents.step);
console.log("sql", query.toSQL());
console.log("counts", query.all());

sqlite.close();
fs.unlinkSync(file);
