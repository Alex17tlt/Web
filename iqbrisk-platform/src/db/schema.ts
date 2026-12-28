import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { Answer, DomainScores } from "../lib/types";

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());

export const leads = sqliteTable("leads", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  utm: text("utm", { mode: "json" }).$type<Record<string, string>>(),
  country: text("country"), // ISO country from the CDN; null if unknown
  createdAt: createdAt(), // first time this address was submitted
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  username: text("username").notNull(),
  certificateName: text("certificate_name"), // optional real name for the certificate; falls back to username
  avatar: text("avatar").notNull().default("a01"),
  locale: text("locale").notNull().default("en"),
  tokenVersion: integer("token_version").notNull().default(1),
  resultSeenAt: integer("result_seen_at", { mode: "timestamp_ms" }),
  dashboardSeenAt: integer("dashboard_seen_at", { mode: "timestamp_ms" }), // set on the first dashboard render
  progressEmails: integer("progress_emails", { mode: "boolean" }).notNull().default(true),
  progressEmailAt: integer("progress_email_at", { mode: "timestamp_ms" }),
  timezone: text("timezone"), // IANA name reported by the browser, e.g. "Europe/Berlin"; null until first seen
  createdAt: createdAt(),
});

export const loginCodes = sqliteTable(
  "login_codes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    codeHash: text("code_hash").notNull(), // HMAC-SHA256, never the plain code
    attempts: integer("attempts").notNull().default(0),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    consumedAt: integer("consumed_at", { mode: "timestamp_ms" }), // used, replaced, or too many attempts
    createdAt: createdAt(),
  },
  (t) => [index("login_codes_user_idx").on(t.userId)],
);

export const quizAttempts = sqliteTable(
  "quiz_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id),
    quizVersion: text("quiz_version").notNull(),
    answers: text("answers", { mode: "json" }).$type<Answer[]>().notNull(),
    iqScore: integer("iq_score").notNull(),
    percentile: integer("percentile").notNull(),
    domainScores: text("domain_scores", { mode: "json" }).$type<DomainScores>().notNull(),
    utm: text("utm", { mode: "json" }).$type<Record<string, string>>(),
    certificateCode: text("certificate_code"), // public ID like IQB-7F3K-92QD, assigned on first use
    startedAt: integer("started_at", { mode: "timestamp_ms" }),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("quiz_attempts_user_idx").on(t.userId),
    uniqueIndex("quiz_attempts_certificate_code_idx").on(t.certificateCode),
  ],
);

export const checkouts = sqliteTable("checkouts", {
  id: text("id").primaryKey(),
  attemptId: text("attempt_id").notNull().references(() => quizAttempts.id),
  email: text("email").notNull(),
  locale: text("locale").notNull(),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref"),
  kind: text("kind", { enum: ["subscription", "report"] }).notNull().default("subscription"),
  status: text("status", { enum: ["pending", "paid", "fulfilled"] }).notNull().default("pending"),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull(),
  country: text("country"), // ISO country from the CDN at checkout time; null if unknown
  userId: text("user_id").references(() => users.id),
  consentAt: integer("consent_at", { mode: "timestamp_ms" }).notNull(),
  withdrawalWaiverAt: integer("withdrawal_waiver_at", { mode: "timestamp_ms" }),
  fulfilledAt: integer("fulfilled_at", { mode: "timestamp_ms" }),
  funnelSessionId: text("funnel_session_id"), // quiz browser session; null when the charge is outside the funnel
  utm: text("utm", { mode: "json" }).$type<Record<string, string>>(), // ad attribution captured at checkout (falls back to attempt.utm)
  cardFunding: text("card_funding"), // "credit" | "debit" | "prepaid" | "unknown"; null if unrecorded or non-card
  refundedAt: integer("refunded_at", { mode: "timestamp_ms" }), // set on full trial refund or dispute
  createdAt: createdAt(),
}, (t) => [index("checkouts_funnel_session_idx").on(t.funnelSessionId)]);

export const subscriptions = sqliteTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    checkoutId: text("checkout_id").references(() => checkouts.id),
    provider: text("provider").notNull(),
    providerCustomerId: text("provider_customer_id"),
    providerSubscriptionId: text("provider_subscription_id"),
    status: text("status", { enum: ["trialing", "active", "canceling", "canceled", "past_due"] }).notNull(),
    currentPeriodEnd: integer("current_period_end", { mode: "timestamp_ms" }).notNull(),
    currency: text("currency"), // "USD" / "EUR" / "JPY" as actually charged; null on old rows
    trialReminderSentAt: integer("trial_reminder_sent_at", { mode: "timestamp_ms" }),
    canceledAt: integer("canceled_at", { mode: "timestamp_ms" }),
    // Why the latest renewal failed. Set by invoice.payment_failed, cleared when the member recovers.
    paymentFailedAt: integer("payment_failed_at", { mode: "timestamp_ms" }),
    paymentFailCode: text("payment_fail_code"), // Stripe decline_code, else code (e.g. "insufficient_funds")
    paymentFailMessage: text("payment_fail_message"),
    paymentFailAttempts: integer("payment_fail_attempts"),
    createdAt: createdAt(),
  },
  (t) => [index("subscriptions_user_idx").on(t.userId)],
);

export const reportPurchases = sqliteTable(
  "report_purchases",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    attemptId: text("attempt_id").notNull().references(() => quizAttempts.id),
    checkoutId: text("checkout_id").notNull().references(() => checkouts.id),
    providerPaymentId: text("provider_payment_id"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull(),
    refundedAt: integer("refunded_at", { mode: "timestamp_ms" }),
    celebratedAt: integer("celebrated_at", { mode: "timestamp_ms" }), // set when the "report is ready" popup is closed
    createdAt: createdAt(),
  },
  (t) => [index("report_purchases_attempt_idx").on(t.attemptId)],
);

export const cancellations = sqliteTable("cancellations", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  subscriptionId: text("subscription_id").notNull().references(() => subscriptions.id),
  reason: text("reason").notNull(),
  suggestion: text("suggestion"),
  offerShown: integer("offer_shown", { mode: "boolean" }).notNull().default(false),
  offerAccepted: integer("offer_accepted", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** Audit trail for every cancellation interaction (email request, failed attempt, completion, offer). */
export const cancellationEvents = sqliteTable(
  "cancellation_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    subscriptionId: text("subscription_id").references(() => subscriptions.id),
    event: text("event", {
      enum: ["email_requested", "email_failed", "canceled", "confirm_failed", "offer_accepted", "offer_failed"],
    }).notNull(),
    detail: text("detail"),
    createdAt: createdAt(),
  },
  (t) => [index("cancellation_events_user_idx").on(t.userId, t.createdAt)],
);

export const subscriptionRenewals = sqliteTable(
  "subscription_renewals",
  {
    id: text("id").primaryKey(),
    subscriptionId: text("subscription_id").notNull().references(() => subscriptions.id),
    userId: text("user_id").notNull().references(() => users.id),
    checkoutId: text("checkout_id").references(() => checkouts.id),
    provider: text("provider").notNull(),
    providerInvoiceId: text("provider_invoice_id"),
    providerPaymentId: text("provider_payment_id"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull(),
    status: text("status", { enum: ["paid", "failed", "refunded"] }).notNull().default("paid"),
    country: text("country"), // ISO country code; from checkout or invoice
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    refundedAt: integer("refunded_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("subscription_renewals_sub_idx").on(t.subscriptionId),
    index("subscription_renewals_user_idx").on(t.userId),
    index("subscription_renewals_checkout_idx").on(t.checkoutId),
    uniqueIndex("subscription_renewals_provider_invoice_idx").on(t.providerInvoiceId),
  ],
);

/** One row per visitor per quiz step. No email, answers, or score. */
export const funnelEvents = sqliteTable(
  "funnel_events",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    step: text("step").notNull(),
    flow: text("flow").notNull().default("default"),
    country: text("country"), // ISO country from the CDN; null if unknown
    /** Seconds on the checkout form for `checkout_time`. Null on every other step. */
    value: integer("value"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("funnel_events_session_step_idx").on(t.sessionId, t.step),
    index("funnel_events_flow_step_idx").on(t.flow, t.step),
    index("funnel_events_country_step_idx").on(t.country, t.step),
    index("funnel_events_created_idx").on(t.createdAt),
    index("funnel_events_flow_created_idx").on(t.flow, t.createdAt),
    index("funnel_events_country_created_idx").on(t.country, t.createdAt),
  ],
);

export const webhookEvents = sqliteTable("webhook_events", {
  id: text("id").primaryKey(), // the provider's event id → prevents double processing
  provider: text("provider").notNull(),
  type: text("type").notNull(),
  payload: text("payload", { mode: "json" }).notNull(),
  processedAt: integer("processed_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

export const gameResults = sqliteTable(
  "game_results",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    game: text("game").notNull(), // "schulte" | "n-back"
    level: integer("level").notNull(), // schulte: grid size; n-back: n
    score: integer("score").notNull(), // schulte: ms (lower = better); n-back: accuracy % (higher = better)
    detail: text("detail", { mode: "json" }).$type<Record<string, number>>(),
    tzOffsetMin: integer("tz_offset_min"), // user's UTC offset in minutes when played; null = unknown
    createdAt: createdAt(),
  },
  (t) => [
    index("game_results_user_game_idx").on(t.userId, t.game, t.level),
    index("game_results_user_created_idx").on(t.userId, t.createdAt),
    index("game_results_created_idx").on(t.createdAt),
  ],
);

/** Tests finished and course lessons completed. Games live in game_results. */
export const activityLog = sqliteTable(
  "activity_log",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    kind: text("kind", { enum: ["test", "lesson"] }).notNull(),
    ref: text("ref").notNull(), // test slug, or "<course slug>:<lesson index>"
    score: integer("score"), // IQ for IQ-type tests; null otherwise
    pct: integer("pct"), // 0-100 result of the test, when it maps to a skill
    tzOffsetMin: integer("tz_offset_min"), // user's UTC offset in minutes when finished; null = unknown
    createdAt: createdAt(),
  },
  (t) => [
    index("activity_log_user_idx").on(t.userId, t.createdAt),
    index("activity_log_created_idx").on(t.createdAt),
  ],
);

/** Small, capped skill gains earned by playing games and finishing tests. Never negative. */
export const skillEvents = sqliteTable(
  "skill_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    domain: text("domain").notNull(),
    delta: real("delta").notNull(),
    source: text("source").notNull(), // "game:<slug>" or "test:<slug>"
    createdAt: createdAt(),
  },
  (t) => [index("skill_events_user_idx").on(t.userId, t.domain, t.createdAt)],
);

/** Every XP award, one row each. Totals are sums of this table. */
export const xpEvents = sqliteTable(
  "xp_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    amount: integer("amount").notNull(),
    source: text("source", { enum: ["game", "activity", "badge"] }).notNull(),
    ref: text("ref").notNull(), // game result id, activity id or badge id
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("xp_events_unique_idx").on(t.userId, t.source, t.ref),
    index("xp_events_user_idx").on(t.userId, t.createdAt),
  ],
);

/** Badges a member has unlocked. seenAt stays null until the unlock has been celebrated. */
export const userAchievements = sqliteTable(
  "user_achievements",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    badgeId: text("badge_id").notNull(),
    unlockedAt: integer("unlocked_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
    seenAt: integer("seen_at", { mode: "timestamp_ms" }),
  },
  (t) => [uniqueIndex("user_achievements_unique_idx").on(t.userId, t.badgeId)],
);

/** Active seconds per member per day (UTC+3 calendar day). Updated in place by /api/heartbeat. */
export const memberActivity = sqliteTable(
  "member_activity",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    day: text("day").notNull(), // YYYY-MM-DD, UTC+3
    seconds: integer("seconds").notNull().default(0),
    lastBeatAt: integer("last_beat_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [uniqueIndex("member_activity_user_day_idx").on(t.userId, t.day), index("member_activity_day_idx").on(t.day)],
);

/** Runtime control for A/B split tests (traffic allocation and winner selection). */
export const experiments = sqliteTable("experiments", {
  id: text("id").primaryKey(),
  variantA: text("variant_a").notNull(),
  variantB: text("variant_b").notNull(),
  /** Percentage of new traffic routed to variantB when status is "running" (0–100). */
  trafficB: integer("traffic_b").notNull().default(50),
  status: text("status", { enum: ["running", "winner_a", "winner_b"] }).notNull().default("running"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

/** Daily Meta Ads spend persisted per funnel so cohorts older than 90 days retain spend history. */
export const adSpendDaily = sqliteTable(
  "ad_spend_daily",
  {
    id: text("id").primaryKey(), // `${funnel}:${day}`
    funnel: text("funnel").notNull(), // "/test" | "/quiz"
    day: text("day").notNull(), // YYYY-MM-DD in the Meta ad account calendar
    currency: text("currency").notNull(),
    spendMinor: integer("spend_minor").notNull(),
    spendUsdCents: integer("spend_usd_cents"), // snapshot at sync time; null if currency lacks FX rate
    timeZone: text("time_zone").notNull(),
    syncedAt: integer("synced_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    uniqueIndex("ad_spend_daily_funnel_day_idx").on(t.funnel, t.day),
    index("ad_spend_daily_day_idx").on(t.day),
  ],
);

/** Shared assumptions for /funnel/predicts (card fee % and planned R2–R6 retention % of R1). */
export const predictsSettings = sqliteTable("predicts_settings", {
  id: text("id").primaryKey(), // "default"
  cardFeePct: real("card_fee_pct").notNull().default(3),
  r2Pct: real("r2_pct").notNull().default(60),
  r3Pct: real("r3_pct").notNull().default(40),
  r4Pct: real("r4_pct").notNull().default(28),
  r5Pct: real("r5_pct").notNull().default(20),
  r6Pct: real("r6_pct").notNull().default(15),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export type AdSpendDaily = typeof adSpendDaily.$inferSelect;
export type PredictsSettings = typeof predictsSettings.$inferSelect;
export type Experiment = typeof experiments.$inferSelect;
export type ActivityLog = typeof activityLog.$inferSelect;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type User = typeof users.$inferSelect;
export type LoginCode = typeof loginCodes.$inferSelect;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
export type Checkout = typeof checkouts.$inferSelect;
export type ReportPurchase = typeof reportPurchases.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type SubscriptionRenewal = typeof subscriptionRenewals.$inferSelect;
export type GameResult = typeof gameResults.$inferSelect;
export type FunnelEvent = typeof funnelEvents.$inferSelect;