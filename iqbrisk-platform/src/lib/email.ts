import { createTranslator } from "next-intl";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import fr from "../../messages/fr.json";
import it from "../../messages/it.json";
import type { Checkout, QuizAttempt, User } from "@/db/schema";
import { DEFAULT_LOCALE, normalizeLocale } from "@/i18n/locales";
import { signToken } from "@/lib/auth/tokens";
import { appUrl, config } from "@/lib/config";
import { formatDate, formatMoney } from "@/lib/format";

const MESSAGES = { en, de, fr, es, it };

function translator(userLocale: string) {
  const locale = normalizeLocale(userLocale) ?? DEFAULT_LOCALE;
  const t = createTranslator({ locale, messages: MESSAGES[locale] as typeof en, namespace: "email" });
  return { locale, t };
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(content: string, footer: string) {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px">
<tr><td style="padding:32px;font-size:15px;line-height:1.6">
<div style="font-size:20px;font-weight:bold;color:#4f46e5;margin-bottom:24px">IQBrisk</div>
${content}
</td></tr></table>
<p style="font-size:12px;color:#64748b;margin-top:16px">${footer}</p>
</td></tr></table></body></html>`;
}

function button(href: string, label: string) {
  return `<p style="margin:28px 0"><a href="${esc(href)}" style="background:#4f46e5;color:#ffffff;text-decoration:none;padding:14px 24px;border-radius:8px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;
}

async function sendEmail(to: string, subject: string, html: string, text: string) {
  if (!config.resendApiKey) {
    console.log(`\n──── [email:dev] ────\nTo: ${to}\nSubject: ${subject}\n\n${text}\n─────────────────────\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: config.emailFrom, to: [to], subject, html, text }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

export async function sendReceiptEmail(user: User, checkout: Checkout, renewalDate: Date) {
  const { locale, t } = translator(user.locale);
  const amount = formatMoney(checkout.amountCents, checkout.currency, locale);
  const price = formatMoney(config.pricing.monthlyCents, config.pricing.currency, locale);
  const greeting = t("greeting", { name: user.username });
  const footer = t("footer", { email: config.supportEmail });
  const renewal = t("receipt.renewal", { price, date: formatDate(renewalDate, locale) });

  const rows: [string, string][] = [
    [t("receipt.item", { days: config.pricing.trialDays }), amount],
    [t("receipt.amount"), amount],
    [t("receipt.date"), formatDate(new Date(), locale)],
    [t("receipt.order"), checkout.id],
  ];
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:16px 0">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0">${esc(k)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:bold">${esc(v)}</td></tr>`,
    )
    .join("")}</table>`;

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(t("receipt.intro"))}</p>${table}<p style="font-size:13px;color:#475569">${esc(renewal)}</p>`,
    esc(footer),
  );
  const text = [greeting, "", t("receipt.intro"), ...rows.map(([k, v]) => `${k}: ${v}`), "", renewal, "", footer].join("\n");
  await sendEmail(user.email, t("receipt.subject"), html, text);
}

export async function sendWelcomeEmail(user: User, attempt: QuizAttempt) {
  const { t } = translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.welcomeLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const greeting = t("greeting", { name: user.username });
  const note = t("welcome.linkNote", { url: appUrl("/login") });
  const footer = t("footer", { email: config.supportEmail });

  const html = layout(
    `<p>${esc(greeting)}</p><p>${esc(t("welcome.intro"))}</p>
<div style="font-size:56px;font-weight:bold;color:#4f46e5;margin:8px 0 16px">${attempt.iqScore}</div>
<p>${esc(t("welcome.body"))}</p>${button(link, t("welcome.cta"))}
<p style="font-size:13px;color:#475569">${esc(note)}</p>`,
    esc(footer),
  );
  const text = [greeting, "", t("welcome.intro"), String(attempt.iqScore), "", t("welcome.body"), "", `${t("welcome.cta")}: ${link}`, "", note, "", footer].join("\n");
  await sendEmail(user.email, t("welcome.subject"), html, text);
}

export async function sendLoginEmail(user: User) {
  const { t } = translator(user.locale);
  const token = await signToken(user.id, user.tokenVersion, "login", config.auth.loginLinkTtl);
  const link = appUrl(`/api/auth/enter?token=${encodeURIComponent(token)}`);
  const footer = t("footer", { email: config.supportEmail });

  const html = layout(
    `<p>${esc(t("login.intro"))}</p>${button(link, t("login.cta"))}<p style="font-size:13px;color:#475569">${esc(t("login.ignore"))}</p>`,
    esc(footer),
  );
  const text = [t("login.intro"), "", link, "", t("login.ignore"), "", footer].join("\n");
  await sendEmail(user.email, t("login.subject"), html, text);
}