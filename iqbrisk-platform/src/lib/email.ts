import { createTranslator } from "next-intl";
import type { Checkout, QuizAttempt, Subscription, User } from "@/db/schema";
import { DEFAULT_LOCALE, normalizeLocale } from "@/i18n/locales";
import { loadMessages } from "@/i18n/messages";
import { signToken } from "@/lib/auth/tokens";
import { appUrl, config } from "@/lib/config";
import { formatDate, formatMoney } from "@/lib/format";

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

function layout(content: string, footer: string) {
  return `<!doctype html><html><body style="margin:0;background:#f7f9fd;font-family:Inter,Arial,Helvetica,sans-serif;color:#101827">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6edf8;border-radius:20px">
<tr><td style="padding:32px;font-size:15px;line-height:1.6">
<div style="font-size:20px;font-weight:800;color:${BRAND};margin-bottom:24px">IQBrisk</div>
${content}
</td></tr></table>
<p style="font-size:12px;color:#7a8797;margin-top:16px">${footer}</p>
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

export async function sendReceiptEmail(user: User, checkout: Checkout, renewalDate: Date) {
  const { locale, t } = await translator(user.locale);
  const amount = formatMoney(checkout.amountCents, checkout.currency, locale);
  const price = formatMoney(config.pricing.monthlyCents, checkout.currency, locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const renewal = t("email.receipt.renewal", { price, date: formatDate(renewalDate, locale) });
  const rows: [string, string][] = [
    [t("email.receipt.item", { days: config.pricing.trialDays }), amount],
    [t("email.receipt.amount"), amount],
    [t("email.receipt.date"), formatDate(new Date(), locale)],
    [t("email.receipt.order"), checkout.id],
  ];

  const html = layout(`<p>${esc(greeting)}</p><p>${esc(t("email.receipt.intro"))}</p>${table(rows)}${small(renewal)}`, esc(footer));
  const text = [greeting, "", t("email.receipt.intro"), ...rows.map(([k, v]) => `${k}: ${v}`), "", renewal, "", footer].join("\n");
  await sendEmail(user.email, t("email.receipt.subject"), html, text);
}

/** One-time upsell receipt. No renewal line: the report does not change the membership. */
export async function sendReportReceiptEmail(user: User, checkout: Checkout) {
  const { locale, t } = await translator(user.locale);
  const amount = formatMoney(checkout.amountCents, checkout.currency, locale);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const note = t("email.reportReceipt.note");
  const rows: [string, string][] = [
    [t("email.reportReceipt.item"), amount],
    [t("email.reportReceipt.amount"), amount],
    [t("email.reportReceipt.date"), formatDate(new Date(), locale)],
    [t("email.reportReceipt.order"), checkout.id],
  ];

  const html = layout(`<p>${esc(greeting)}</p><p>${esc(t("email.reportReceipt.intro"))}</p>${table(rows)}${small(note)}`, esc(footer));
  const text = [greeting, "", t("email.reportReceipt.intro"), ...rows.map(([k, v]) => `${k}: ${v}`), "", note, "", footer].join("\n");
  await sendEmail(user.email, t("email.reportReceipt.subject"), html, text);
}

/** The Brain Booster Pack file, attached. A sign-in link opens the dashboard copy as well. */
export async function sendReportPdfEmail(user: User, pdf: Uint8Array, filename: string) {
  const { t } = await translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.welcomeLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const greeting = t("email.greeting", { name: user.username });
  const footer = t("email.footer", { email: config.supportEmail });
  const intro = t("email.reportDelivery.intro");
  const body = t("email.reportDelivery.body");
  const cta = t("email.reportDelivery.cta");

  const html = layout(`<p>${esc(greeting)}</p><p>${esc(intro)}</p><p>${esc(body)}</p>${button(link, cta)}`, esc(footer));
  const text = [greeting, "", intro, "", body, "", `${cta}: ${link}`, "", footer].join("\n");
  await sendEmail(user.email, t("email.reportDelivery.subject"), html, text, [{ filename, content: pdf }]);
}

export async function sendWelcomeEmail(user: User, attempt: QuizAttempt) {
  const { t } = await translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.welcomeLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const greeting = t("email.greeting", { name: user.username });
  const note = t("email.welcome.linkNote", { url: appUrl("/login") });
  const footer = t("email.footer", { email: config.supportEmail });

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(t("email.welcome.intro"))}</p>
<div style="font-size:56px;font-weight:800;color:${BRAND};margin:8px 0 16px">${attempt.iqScore}</div>
<p>${esc(t("email.welcome.body"))}</p>${button(link, t("email.welcome.cta"))}${small(note)}`,
    esc(footer),
  );
  const text = [greeting, "", t("email.welcome.intro"), String(attempt.iqScore), "", t("email.welcome.body"), "", `${t("email.welcome.cta")}: ${link}`, "", note, "", footer].join("\n");
  await sendEmail(user.email, t("email.welcome.subject"), html, text);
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
  const price = formatMoney(config.pricing.monthlyCents, sub.currency ?? config.pricing.currency, locale);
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