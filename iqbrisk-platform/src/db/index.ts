import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

const file = process.env.DATABASE_PATH ?? "./data/app.db";

/** Adds columns in place. Existing rows keep their step and timestamp, with value left null and flow defaulted. */
function addFunnelColumns(sqlite: Database.Database) {
  const table = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'funnel_events'").get();
  if (!table) return;
  const cols = sqlite.prepare("PRAGMA table_info(funnel_events)").all() as { name: string }[];
  if (!cols.some((col) => col.name === "value")) {
    sqlite.exec("ALTER TABLE funnel_events ADD COLUMN value integer");
  }
  if (!cols.some((col) => col.name === "flow")) {
    sqlite.exec("ALTER TABLE funnel_events ADD COLUMN flow text NOT NULL DEFAULT 'default'");
  }
  if (!cols.some((col) => col.name === "country")) {
    sqlite.exec("ALTER TABLE funnel_events ADD COLUMN country text");
    try {
      sqlite.exec(`
        UPDATE funnel_events
        SET country = (
          SELECT country FROM checkouts
          WHERE checkouts.funnel_session_id = funnel_events.session_id AND checkouts.country IS NOT NULL
          LIMIT 1
        )
        WHERE country IS NULL
      `);
    } catch {}
  }
}

function ensureSubscriptionRenewalsTable(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS subscription_renewals (
      id text PRIMARY KEY NOT NULL,
      subscription_id text NOT NULL REFERENCES subscriptions(id),
      user_id text NOT NULL REFERENCES users(id),
      checkout_id text REFERENCES checkouts(id),
      provider text NOT NULL,
      provider_invoice_id text,
      provider_payment_id text,
      amount_cents integer NOT NULL,
      currency text NOT NULL,
      status text NOT NULL DEFAULT 'paid',
      country text,
      paid_at integer,
      refunded_at integer,
      created_at integer NOT NULL
    );
    CREATE INDEX IF NOT EXISTS subscription_renewals_sub_idx ON subscription_renewals(subscription_id);
    CREATE INDEX IF NOT EXISTS subscription_renewals_user_idx ON subscription_renewals(user_id);
    CREATE INDEX IF NOT EXISTS subscription_renewals_checkout_idx ON subscription_renewals(checkout_id);
    CREATE UNIQUE INDEX IF NOT EXISTS subscription_renewals_provider_invoice_idx ON subscription_renewals(provider_invoice_id);
  `);
}

function open() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  addFunnelColumns(sqlite);
  ensureSubscriptionRenewalsTable(sqlite);
  return drizzle(sqlite, { schema });
}

// Reuse one connection across hot reloads in dev
const globalForDb = globalThis as unknown as { __db?: ReturnType<typeof open> };
export const db = globalForDb.__db ?? open();
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;