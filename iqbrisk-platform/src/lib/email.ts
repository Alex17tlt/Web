import { createTranslator } from "next-intl";
import type { Checkout, Subscription, User } from "@/db/schema";
import { DEFAULT_LOCALE, normalizeLocale } from "@/i18n/locales";
import { loadMessages } from "@/i18n/messages";
import { signToken } from "@/lib/auth/tokens";
import { appUrl, config, offerFor } from "@/lib/config";
import { formatDate, formatMoney } from "@/lib/format";
import { getPaymentProvider } from "@/lib/payments";
import type { Progress } from "@/lib/progress";

const BRAND = "#315cff";

async function translator(userLocale: string) {
  const locale = normalizeLocale(userLocale) ?? DEFAULT_LOCALE;
  const t = createTranslator({ locale, messages: await loadMessages(locale) });
  return { locale, t };
}

function formatDateTime(date: Date, locale: string) {
  const formatted = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(date);
  return `${formatted} UTC`;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(content: string, footer: string, preview = "") {
  const hidden = preview
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f7f9fd">${esc(preview)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
    : "";
  const foot = footer ? `<p style="font-size:12px;color:#7a8797;margin-top:16px">${footer}</p>` : "";
  return `<!doctype html><html><body style="margin:0;background:#f7f9fd;font-family:Inter,'Hiragino Sans','Yu Gothic','Meiryo',Arial,Helvetica,sans-serif;color:#101827">
${hidden}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6edf8;border-radius:20px">
<tr><td style="padding:32px;font-size:15px;line-height:1.6">
<div style="font-size:20px;font-weight:800;color:${BRAND};margin-bottom:24px">IQBrisk</div>
${content}
</td></tr></table>
${foot}
</td></tr></table></body></html>`;
}

function button(href: string, label: string) {
  return `<p style="margin:28px 0"><a href="${esc(href)}" style="background:${BRAND};color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;
}

function table(rows: [string, string][]) {
  const tr = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e6edf8;color:#5e6b7d">${esc(k)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #e6edf8;font-weight:bold">${esc(v)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:16px 0">${tr}</table>`;
}

const small = (s: string) => `<p style="font-size:13px;color:#5e6b7d">${esc(s)}</p>`;
const feature = (title: string, body: string) => `<p style="margin:0 0 12px"><strong>${esc(title)}</strong> ${esc(body)}</p>`;
const heading = (text: string) => `<p style="font-weight:800;margin:28px 0 8px">${esc(text)}</p>`;
const signoff = (line: string, team: string) => `<p style="margin-top:28px">${esc(line)}<br>${esc(team)}</p>`;

async function paymentFacts(checkout: Checkout) {
  try {
    return await getPaymentProvider(checkout.provider).paymentSummary(checkout);
  } catch (err) {
    console.error("[email] payment summary failed", err);
    return { card: null as string | null, invoiceId: checkout.id.slice(0, 8).toUpperCase(), statementDescriptor: "IQBRISK" };
  }
}

type Attachment = { filename: string; content: Uint8Array };

async function sendEmail(to: string, subject: string, html: string, text: string, attachments: Attachment[] = []) {
  if (!config.resendApiKey) {
    const files = attachments.map((a) => `${a.filename} (${a.content.byteLength} bytes)`).join(", ");
    console.log(`\n──── [email:dev] ────\nTo: ${to}\nSubject: ${subject}\n${files ? `Attachments: ${files}\n` : ""}\n${text}\n─────────────────────\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: config.emailFrom,
      to: [to],
      reply_to: config.supportEmail,
      subject,
      html,
      text,
      ...(attachments.length
        ? { attachments: attachments.map((a) => ({ filename: a.filename, content: Buffer.from(a.content).toString("base64") })) }
        : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

/** After the quiz: one email with the score withheld, a sign-in button, and the trial receipt. */
export async function sendWelcomeEmail(user: User, checkout: Checkout, trialEnds: Date) {
  const { locale, t } = await translator(user.locale);
  const facts = await paymentFacts(checkout);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.welcomeLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const paid = formatMoney(checkout.amountCents, checkout.currency, locale);
  const price = formatMoney(offerFor(checkout.currency).monthlyCents, checkout.currency, locale);
  const when = formatDate(trialEnds, locale);
  const greeting = t("email.welcome.greeting");
  const intro = t("email.welcome.intro");
  const cta = t("email.welcome.cta");
  const plan = t("email.welcome.planLead");
  const results = [t("email.welcome.benefits.resultsTitle"), t("email.welcome.benefits.results")] as const;
  const practice = [t("email.welcome.benefits.practiceTitle"), t("email.welcome.benefits.practice")] as const;
  const progress = [t("email.welcome.benefits.progressTitle"), t("email.welcome.benefits.progress")] as const;
  const nudge = t("email.welcome.nudge");
  const summary = t("email.welcome.summaryTitle");
  const renewal = t("email.welcome.renewal", { price, period: t("email.welcome.period"), date: when });
  const questions = t("email.welcome.questions", { email: config.supportEmail });
  const closing = t("email.welcome.signoff");
  const team = t("email.welcome.team");
  const rows: [string, string][] = [
    [t("email.welcome.trial"), t("email.welcome.trialValue", { days: config.pricing.trialDays })],
    [t("email.welcome.paidToday"), paid],
    [t("email.welcome.method"), facts.card ?? t("email.cardFallback")],
    [t("email.welcome.invoice"), facts.invoiceId],
  ];

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(intro)}</p>${button(link, cta)}<p>${esc(plan)}</p>${feature(...results)}${feature(...practice)}${feature(...progress)}<p>${esc(nudge)}</p>${heading(summary)}${table(rows)}<p>${esc(renewal)}</p><p>${esc(questions)}</p>${signoff(closing, team)}`,
    "",
    t("email.welcome.preheader"),
  );
  const text = [
    greeting,
    "",
    intro,
    "",
    `${cta}: ${link}`,
    "",
    plan,
    `- ${results.join(" ")}`,
    `- ${practice.join(" ")}`,
    `- ${progress.join(" ")}`,
    "",
    nudge,
    "",
    summary,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    renewal,
    "",
    questions,
    "",
    closing,
    team,
  ].join("\n");
  await sendEmail(user.email, t("email.welcome.subject"), html, text);
}

/** One-time Brain Boost Pack email. The file is attached when we have it; the receipt is always in the body. */
export async function sendPackEmail(user: User, checkout: Checkout, attachment: { filename: string; content: Uint8Array } | null) {
  const { locale, t } = await translator(user.locale);
  const facts = await paymentFacts(checkout);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.welcomeLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const paid = formatMoney(checkout.amountCents, checkout.currency, locale);
  const paidOn = formatDate(checkout.fulfilledAt ?? new Date(), locale);
  const greeting = t("email.pack.greeting");
  const intro = t("email.pack.intro");
  const cta = t("email.pack.cta");
  const analysis = [t("email.pack.benefits.analysisTitle"), t("email.pack.benefits.analysis")] as const;
  const certificate = [t("email.pack.benefits.certificateTitle"), t("email.pack.benefits.certificate")] as const;
  const games = [t("email.pack.benefits.gamesTitle"), t("email.pack.benefits.games")] as const;
  const receipt = t("email.pack.receiptTitle");
  const note = t("email.pack.note", { descriptor: facts.statementDescriptor });
  const closing = t("email.pack.signoff");
  const team = t("email.pack.team");
  const rows: [string, string][] = [
    [t("email.pack.purchase"), t("email.pack.item")],
    [t("email.pack.amount"), paid],
    [t("email.pack.date"), paidOn],
    [t("email.pack.method"), facts.card ?? t("email.cardFallback")],
    [t("email.pack.invoice"), facts.invoiceId],
  ];

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(intro)}</p>${feature(...analysis)}${feature(...certificate)}${feature(...games)}${button(link, cta)}${heading(receipt)}${table(rows)}<p>${esc(note)}</p>${signoff(closing, team)}`,
    "",
    t("email.pack.preheader"),
  );
  const text = [
    greeting,
    "",
    intro,
    `- ${analysis.join(" ")}`,
    `- ${certificate.join(" ")}`,
    `- ${games.join(" ")}`,
    "",
    `${cta}: ${link}`,
    "",
    receipt,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    note,
    "",
    closing,
    team,
  ].join("\n");
  await sendEmail(user.email, t("email.pack.subject"), html, text, attachment ? [attachment] : []);
}

/** Sign-in email: 6-digit code (primary) + 1-hour magic link (fallback). */
export async function sendLoginEmail(user: User, code: string, nextPath?: string) {
  const { t } = await translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.loginLinkTtl);
  const params = new URLSearchParams({ token });
  if (nextPath && nextPath.startsWith("/dashboard") && !nextPath.includes("\\") && !nextPath.includes("//")) {
    params.set("next", nextPath);
  }
  const link = appUrl(`/api/auth/enter?${params}`);
  const footer = t("email.footer", { email: config.supportEmail });
  const codeNote = t("loginCode.email.codeNote", { minutes: config.auth.loginCodeTtlMinutes });

  const html = layout(
    `<p>${esc(t("loginCode.email.intro"))}</p>
<div style="font-size:38px;font-weight:800;letter-spacing:8px;color:${BRAND};margin:8px 0 4px;font-family:'SFMono-Regular',Consolas,Menlo,monospace">${code}</div>
${small(codeNote)}
<p style="margin-top:28px">${esc(t("loginCode.email.linkIntro"))}</p>${button(link, t("loginCode.email.cta"))}${small(t("loginCode.email.ignore"))}`,
    esc(footer),
  );
  const text = [
    t("loginCode.email.intro"),
    "",
    code,
    codeNote,
    "",
    t("loginCode.email.linkIntro"),
    link,
    "",
    t("loginCode.email.ignore"),
    "",
    footer,
  ].join("\n");
  await sendEmail(user.email, t("loginCode.email.subject", { code }), html, text);
}

export async function sendCancellationEmail(user: User, info: { accessUntil: Date; canceledAt: Date; reference: string }) {
  const { locale, t } = await translator(user.locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const access = t("cancel.email.access", { date: formatDate(info.accessUntil, locale) });
  const changedMind = t("cancel.email.changedMind", { email: config.supportEmail });
  const rows: [string, string][] = [
    [t("cancel.email.date"), formatDateTime(info.canceledAt, locale)],
    [t("cancel.email.reference"), info.reference.slice(0, 8).toUpperCase()],
  ];

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(t("cancel.email.intro"))}</p><p>${esc(access)}</p>${table(rows)}${small(changedMind)}`,
    esc(footer),
  );
  const text = [greeting, "", t("cancel.email.intro"), access, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", changedMind, "", footer].join("\n");
  await sendEmail(user.email, t("cancel.email.subject"), html, text);
}

/* ───────── Billing emails ───────── */

async function loginLink(user: User, ttl: string, next?: string) {
  const token = await signToken(user.id, user.tokenVersion, "login", ttl);
  const q = new URLSearchParams({ token });
  if (next) q.set("next", next);
  return appUrl(`/api/auth/enter?${q}`);
}

const para = (s: string) => `<p>${esc(s)}</p>`;

/** Member confirmed they want to leave. The link opens the cancellation screens; nothing is canceled yet. */
export async function sendCancelInstructionsEmail(user: User) {
  const { t } = await translator(user.locale);
  const link = await loginLink(user, config.auth.reminderLinkTtl, "/account/cancel");
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const intro = t("cancel.email.leaving.intro");
  const body = t("cancel.email.leaving.body");
  const cta = t("cancel.email.leaving.cta");

  const html = layout(`${para(greeting)}${para(intro)}${para(body)}${button(link, cta)}`, esc(footer));
  const text = [greeting, "", intro, "", body, "", `${cta}: ${link}`, "", footer].join("\n");
  await sendEmail(user.email, t("cancel.email.leaving.subject"), html, text);
}

/** ~24h before the first full charge: date, amount, and one-click cancel (card-network + consumer-law expectation). */
export async function sendTrialReminderEmail(user: User, sub: Subscription) {
  const { locale, t } = await translator(user.locale);
  const price = formatMoney(offerFor(sub.currency ?? config.pricing.currency).monthlyCents, sub.currency ?? config.pricing.currency, locale);
  const when = formatDateTime(sub.currentPeriodEnd, locale);
  const manage = await loginLink(user, config.auth.reminderLinkTtl, "/account");
  const cancel = await loginLink(user, config.auth.reminderLinkTtl, "/account/cancel");

  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const intro = t("billing.email.trialReminder.intro");
  const body = t("billing.email.trialReminder.body", { date: when, price });
  const cancelNote = t("billing.email.trialReminder.cancelNote", { date: when });
  const cancelLabel = t("billing.email.trialReminder.cancelLink");
  const manageLabel = t("billing.email.trialReminder.manage");
  const rows: [string, string][] = [
    [t("billing.email.trialReminder.chargeDate"), when],
    [t("billing.email.trialReminder.amount"), price],
  ];

  const html = layout(
    `${para(greeting)}${para(intro)}${table(rows)}${para(body)}${button(manage, manageLabel)}
<p style="font-size:13px;color:#5e6b7d">${esc(cancelNote)} <a href="${esc(cancel)}" style="color:${BRAND};font-weight:bold">${esc(cancelLabel)}</a></p>`,
    esc(footer),
  );
  const text = [greeting, "", intro, ...rows.map(([k, v]) => `${k}: ${v}`), "", body, "", `${manageLabel}: ${manage}`, "", cancelNote, `${cancelLabel}: ${cancel}`, "", footer].join("\n");
  const subject = t("billing.email.trialReminder.subject", { date: formatDate(sub.currentPeriodEnd, locale) });
  await sendEmail(user.email, subject, html, text);
}

export type RenewalInfo = { amountCents: number; currency: string; paidAt: Date; number: string; url: string | null; nextRenewal: Date };

/** Every successful monthly charge (Stripe's own receipts are off). */
export async function sendRenewalReceiptEmail(user: User, inv: RenewalInfo) {
  const { locale, t } = await translator(user.locale);
  const amount = formatMoney(inv.amountCents, inv.currency, locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const intro = t("billing.email.renewal.intro");
  const next = t("billing.email.renewal.next", { date: formatDate(inv.nextRenewal, locale) });
  const rows: [string, string][] = [
    [t("billing.email.renewal.item"), amount],
    [t("billing.email.renewal.amount"), amount],
    [t("billing.email.renewal.date"), formatDate(inv.paidAt, locale)],
    [t("billing.email.renewal.invoice"), inv.number],
  ];
  const viewLabel = t("billing.email.renewal.viewInvoice");

  const html = layout(
    `${para(greeting)}${para(intro)}${table(rows)}${inv.url ? button(inv.url, viewLabel) : ""}${small(next)}`,
    esc(footer),
  );
  const text = [greeting, "", intro, ...rows.map(([k, v]) => `${k}: ${v}`), ...(inv.url ? ["", `${viewLabel}: ${inv.url}`] : []), "", next, "", footer].join("\n");
  await sendEmail(user.email, t("billing.email.renewal.subject"), html, text);
}

/** First failed renewal attempt only; Stripe keeps retrying in the background. */
export async function sendPaymentFailedEmail(user: User, info: { amountCents: number; currency: string }) {
  const { locale, t } = await translator(user.locale);
  const amount = formatMoney(info.amountCents, info.currency, locale);
  const link = await loginLink(user, config.auth.reminderLinkTtl, "/account");
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const intro = t("billing.email.failed.intro", { amount });
  const body = t("billing.email.failed.body");
  const cta = t("billing.email.failed.cta");

  const html = layout(`${para(greeting)}${para(intro)}${para(body)}${button(link, cta)}`, esc(footer));
  const text = [greeting, "", intro, "", body, "", `${cta}: ${link}`, "", footer].join("\n");
  await sendEmail(user.email, t("billing.email.failed.subject"), html, text);
}
/** Monthly summary of the member's own wins, or a warm nudge after a quiet stretch. Never shows declines. */
export async function sendProgressEmail(user: User, progress: Progress, variant: "active" | "back") {
  const { locale, t } = await translator(user.locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = `${t("progressEmail.footer")} ${t("email.footer", { email: config.supportEmail })}`;
  const settings = await loginLink(user, config.auth.reminderLinkTtl, "/account");
  const settingsLabel = t("account.title");
  const nf = new Intl.NumberFormat(locale);

  if (variant === "back") {
    const intro = t("progressEmail.back.intro");
    const body = t("progressEmail.back.body");
    const cta = t("progressEmail.back.cta");
    const link = await loginLink(user, config.auth.reminderLinkTtl, "/games");
    const html = layout(
      `${para(greeting)}${para(intro)}${para(body)}${button(link, cta)}<p style="font-size:13px"><a href="${esc(settings)}" style="color:${BRAND}">${esc(settingsLabel)}</a></p>`,
      esc(footer),
    );
    const text = [greeting, "", intro, "", body, "", `${cta}: ${link}`, "", `${settingsLabel}: ${settings}`, "", footer].join("\n");
    await sendEmail(user.email, t("progressEmail.subject.back", { name: user.username }), html, text);
    return;
  }

  const intro = t("progressEmail.active.intro");
  const cta = t("progressEmail.active.cta");
  const keepGoing = t("progressEmail.active.keepGoing");
  const link = await loginLink(user, config.auth.reminderLinkTtl, "/dashboard");
  const rows: [string, string][] = [
    [t("progressEmail.stats.days"), nf.format(progress.activeDays)],
    [t("progressEmail.stats.sessions"), nf.format(progress.sessions)],
    [t("progressEmail.stats.xp"), nf.format(progress.xp)],
  ];
  const wins = progress.growth.slice(0, 3).map((g) =>
    t("progressEmail.active.growthRow", { domain: t(`domains.${g.domain}`), points: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(g.gained) }),
  );
  if (progress.iq) wins.push(t("progressEmail.active.iq", { baseline: progress.iq.baseline, latest: progress.iq.latest }));
  const winsHtml = wins.length
    ? `${heading(t("progressEmail.active.growthTitle"))}${wins.map((w) => `<p style="margin:0 0 8px">${esc(w)}</p>`).join("")}`
    : "";

  const html = layout(
    `${para(greeting)}${para(intro)}${table(rows)}${winsHtml}${para(keepGoing)}${button(link, cta)}<p style="font-size:13px"><a href="${esc(settings)}" style="color:${BRAND}">${esc(settingsLabel)}</a></p>`,
    esc(footer),
  );
  const text = [
    greeting, "", intro, "",
    ...rows.map(([k, v]) => `${k}: ${v}`), "",
    ...wins.map((w) => `- ${w}`), ...(wins.length ? [""] : []),
    keepGoing, "", `${cta}: ${link}`, "", `${settingsLabel}: ${settings}`, "", footer,
  ].join("\n");
  await sendEmail(user.email, t("progressEmail.subject.active", { days: progress.activeDays }), html, text);
}
