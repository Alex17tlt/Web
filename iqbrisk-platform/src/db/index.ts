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

/** Daily-session and progress features: activity_log table and two users columns. Safe to run on every start. */
function ensureActivityStorage(sqlite: Database.Database) {
  const users = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!users) return; // fresh database: db:push creates everything
  const cols = sqlite.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (!cols.some((col) => col.name === "progress_emails")) {
    sqlite.exec("ALTER TABLE users ADD COLUMN progress_emails integer NOT NULL DEFAULT 1");
  }
  if (!cols.some((col) => col.name === "progress_email_at")) {
    sqlite.exec("ALTER TABLE users ADD COLUMN progress_email_at integer");
  }
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS activity_log (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL REFERENCES users(id),
      kind text NOT NULL,
      ref text NOT NULL,
      score integer,
      created_at integer NOT NULL
    );
    CREATE INDEX IF NOT EXISTS activity_log_user_idx ON activity_log(user_id, created_at);
    CREATE TABLE IF NOT EXISTS skill_events (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL REFERENCES users(id),
      domain text NOT NULL,
      delta real NOT NULL,
      source text NOT NULL,
      created_at integer NOT NULL
    );
    CREATE INDEX IF NOT EXISTS skill_events_user_idx ON skill_events(user_id, domain, created_at);
  `);
  const activityCols = sqlite.prepare("PRAGMA table_info(activity_log)").all() as { name: string }[];
  if (!activityCols.some((col) => col.name === "pct")) {
    sqlite.exec("ALTER TABLE activity_log ADD COLUMN pct integer");
  }
}

/** XP ledger, badges, timezone capture. Safe to run on every start; db:push creates the same on fresh databases. */
function ensureAchievementStorage(sqlite: Database.Database) {
  const users = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!users) return;
  const has = (table: string, column: string) =>
    (sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).some((c) => c.name === column);
  if (!has("users", "timezone")) {
    try { sqlite.exec("ALTER TABLE users ADD COLUMN timezone text"); } catch {}
  }
  for (const table of ["game_results", "activity_log"]) {
    const exists = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
    if (exists && !has(table, "tz_offset_min")) {
      try { sqlite.exec(`ALTER TABLE ${table} ADD COLUMN tz_offset_min integer`); } catch {}
    }
  }
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS xp_events (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL REFERENCES users(id),
      amount integer NOT NULL,
      source text NOT NULL,
      ref text NOT NULL,
      created_at integer NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS xp_events_unique_idx ON xp_events(user_id, source, ref);
    CREATE INDEX IF NOT EXISTS xp_events_user_idx ON xp_events(user_id, created_at);
    CREATE TABLE IF NOT EXISTS user_achievements (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL REFERENCES users(id),
      badge_id text NOT NULL,
      unlocked_at integer NOT NULL,
      seen_at integer
    );
    CREATE UNIQUE INDEX IF NOT EXISTS user_achievements_unique_idx ON user_achievements(user_id, badge_id);
  `);
}

/** PRAGMA user_version once this backfill has run. */
const DASHBOARD_SEEN_BACKFILLED = 1;

/**
 * First dashboard visit. Members who existed before the column are marked seen at signup, exactly once.
 * This must not depend on the column being missing: `db:push` runs before the app starts and already adds
 * the column, which used to make the old "column is new" check skip the backfill and leave every earlier
 * member with no value (so analytics could not see them). Tracked by user_version instead.
 */
export function backfillDashboardSeen(sqlite: Database.Database) {
  const users = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!users) return;
  const cols = sqlite.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (!cols.some((col) => col.name === "dashboard_seen_at")) {
    sqlite.exec("ALTER TABLE users ADD COLUMN dashboard_seen_at integer");
  }
  if ((sqlite.pragma("user_version", { simple: true }) as number) >= DASHBOARD_SEEN_BACKFILLED) return;
  sqlite.exec("UPDATE users SET dashboard_seen_at = created_at WHERE dashboard_seen_at IS NULL");
  sqlite.pragma(`user_version = ${DASHBOARD_SEEN_BACKFILLED}`);
}

/** Time-on-platform heartbeats. Safe to run on every start; db:push creates the same on fresh databases. */
function ensureMemberActivityStorage(sqlite: Database.Database) {
  const users = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!users) return;
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS member_activity (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL REFERENCES users(id),
      day text NOT NULL,
      seconds integer NOT NULL DEFAULT 0,
      last_beat_at integer NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS member_activity_user_day_idx ON member_activity(user_id, day);
    CREATE INDEX IF NOT EXISTS member_activity_day_idx ON member_activity(day);
  `);
}

/** Failed-renewal reason columns on subscriptions. Safe to run on every start; db:push creates the same on fresh databases. */
function ensureSubscriptionPaymentFailure(sqlite: Database.Database) {
  const table = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'subscriptions'").get();
  if (!table) return;
  const cols = (sqlite.prepare("PRAGMA table_info(subscriptions)").all() as { name: string }[]).map((c) => c.name);
  const add = (name: string, type: string) => {
    if (!cols.includes(name)) sqlite.exec(`ALTER TABLE subscriptions ADD COLUMN ${name} ${type}`);
  };
  add("payment_failed_at", "integer");
  add("payment_fail_code", "text");
  add("payment_fail_message", "text");
  add("payment_fail_attempts", "integer");
}

/** Audit trail for cancellation requests and failures. Safe to run on every start; db:push creates the same on fresh databases. */
function ensureCancellationEventsTable(sqlite: Database.Database) {
  const users = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!users) return;
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS cancellation_events (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL REFERENCES users(id),
      subscription_id text REFERENCES subscriptions(id),
      event text NOT NULL,
      detail text,
      created_at integer NOT NULL
    );
    CREATE INDEX IF NOT EXISTS cancellation_events_user_idx ON cancellation_events(user_id, created_at);
  `);
}

/** Adds checkouts.utm for direct ad-creative attribution and backfills existing rows from quiz_attempts. */
export function ensureCheckoutUtmColumn(sqlite: Database.Database) {
  const table = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'checkouts'").get();
  if (!table) return;
  const cols = sqlite.prepare("PRAGMA table_info(checkouts)").all() as { name: string }[];
  if (!cols.some((col) => col.name === "utm")) {
    sqlite.exec("ALTER TABLE checkouts ADD COLUMN utm text");
  }
  try {
    sqlite.exec(`
      UPDATE checkouts
      SET utm = (
        SELECT utm FROM quiz_attempts
        WHERE quiz_attempts.id = checkouts.attempt_id AND quiz_attempts.utm IS NOT NULL
      )
      WHERE utm IS NULL
        AND EXISTS (
          SELECT 1 FROM quiz_attempts
          WHERE quiz_attempts.id = checkouts.attempt_id AND quiz_attempts.utm IS NOT NULL
        )
    `);
  } catch {}
}

/** Adds checkouts.refunded_at for full trial refunds and disputes. */
export function ensureCheckoutRefundedAtColumn(sqlite: Database.Database) {
  const table = sqlite.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'checkouts'").get();
  if (!table) return;
  const cols = sqlite.prepare("PRAGMA table_info(checkouts)").all() as { name: string }[];
  if (!cols.some((col) => col.name === "refunded_at")) {
    sqlite.exec("ALTER TABLE checkouts ADD COLUMN refunded_at integer");
  }
}

/** Daily Meta Ads spend history for cohorts older than 90 days. */
function ensureAdSpendDailyTable(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS ad_spend_daily (
      id text PRIMARY KEY NOT NULL,
      funnel text NOT NULL,
      day text NOT NULL,
      currency text NOT NULL,
      spend_minor integer NOT NULL,
      spend_usd_cents integer,
      time_zone text NOT NULL,
      synced_at integer NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS ad_spend_daily_funnel_day_idx ON ad_spend_daily(funnel, day);
    CREATE INDEX IF NOT EXISTS ad_spend_daily_day_idx ON ad_spend_daily(day);
  `);
}

/** Shared /funnel/predicts assumptions (card fee % and R2–R6 retention % of R1). */
function ensurePredictsSettingsTable(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS predicts_settings (
      id text PRIMARY KEY NOT NULL,
      card_fee_pct real NOT NULL DEFAULT 3,
      r2_pct real NOT NULL DEFAULT 60,
      r3_pct real NOT NULL DEFAULT 40,
      r4_pct real NOT NULL DEFAULT 28,
      r5_pct real NOT NULL DEFAULT 20,
      r6_pct real NOT NULL DEFAULT 15,
      updated_at integer NOT NULL
    );
  `);
}

/** Runtime A/B split-test controls. Safe to run on every start; db:push creates the same on fresh databases. */
function ensureExperimentsTable(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS experiments (
      id text PRIMARY KEY NOT NULL,
      variant_a text NOT NULL,
      variant_b text NOT NULL,
      traffic_b integer NOT NULL DEFAULT 50,
      status text NOT NULL DEFAULT 'running',
      updated_at integer NOT NULL
    );
  `);
}

function open() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  addFunnelColumns(sqlite);
  ensureCheckoutUtmColumn(sqlite);
  ensureCheckoutRefundedAtColumn(sqlite);
  ensureSubscriptionRenewalsTable(sqlite);
  ensureActivityStorage(sqlite);
  ensureAchievementStorage(sqlite);
  backfillDashboardSeen(sqlite);
  ensureMemberActivityStorage(sqlite);
  ensureSubscriptionPaymentFailure(sqlite);
  ensureCancellationEventsTable(sqlite);
  ensureExperimentsTable(sqlite);
  ensureAdSpendDailyTable(sqlite);
  ensurePredictsSettingsTable(sqlite);
  return drizzle(sqlite, { schema });
}

// Reuse one connection across hot reloads in dev
const globalForDb = globalThis as unknown as { __db?: ReturnType<typeof open> };
export const db = globalForDb.__db ?? open();
if (process.env.NODE_ENV !== "production") globalForDb.__db = db;