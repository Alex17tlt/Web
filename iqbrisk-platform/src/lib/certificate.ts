import { randomInt } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { quizAttempts, users, type QuizAttempt, type User } from "@/db/schema";
import { translatorFor } from "@/i18n/translator";
import { appUrl } from "@/lib/config";
import { formatDate } from "@/lib/format";

// No 0/O, 1/I/L: easy to read aloud and type
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function randomCode() {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `IQB-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** "iqb7f3k92qd" / "IQB-7F3K-92QD" → "IQB-7F3K-92QD", or null if it can't be a code. */
export function normalizeCertificateCode(input: string) {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^IQB[A-Z0-9]{8}$/.test(raw)) return null;
  return `IQB-${raw.slice(3, 7)}-${raw.slice(7)}`;
}

/** Returns the attempt's public certificate code, creating it on first use. */
export function ensureCertificateCode(attempt: QuizAttempt): string {
  if (attempt.certificateCode) return attempt.certificateCode;
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    try {
      const res = db
        .update(quizAttempts)
        .set({ certificateCode: code })
        .where(and(eq(quizAttempts.id, attempt.id), isNull(quizAttempts.certificateCode)))
        .run();
      if (res.changes > 0) return code;
      // another request assigned one in the meantime
      const existing = db
        .select({ code: quizAttempts.certificateCode })
        .from(quizAttempts)
        .where(eq(quizAttempts.id, attempt.id))
        .get();
      if (existing?.code) return existing.code;
    } catch (err) {
      if (!String(err).includes("UNIQUE")) throw err; // collision → try another code
    }
  }
  throw new Error(`Could not assign a certificate code to attempt ${attempt.id}`);
}

export function displayName(user: Pick<User, "certificateName" | "username">) {
  return user.certificateName?.trim() || user.username;
}

export function verifyUrl(code: string) {
  return appUrl(`/verify/${code}`);
}

/** An attempt only if it belongs to this user (for private downloads). */
export function getOwnedAttempt(userId: string, attemptId: string) {
  return db
    .select()
    .from(quizAttempts)
    .where(and(eq(quizAttempts.id, attemptId), eq(quizAttempts.userId, userId)))
    .get();
}

/** Public lookup. Selects only what may be shown publicly: never the email. */
export function findCertificate(input: string) {
  const code = normalizeCertificateCode(input);
  if (!code) return null;
  return (
    db
      .select({
        attempt: {
          iqScore: quizAttempts.iqScore,
          percentile: quizAttempts.percentile,
          certificateCode: quizAttempts.certificateCode,
          createdAt: quizAttempts.createdAt,
        },
        user: { username: users.username, certificateName: users.certificateName, locale: users.locale },
      })
      .from(quizAttempts)
      .innerJoin(users, eq(users.id, quizAttempts.userId))
      .where(eq(quizAttempts.certificateCode, code))
      .get() ?? null
  );
}

/** Certificate data defaults to the member's saved language; an embedded preview can use the request locale. */
export async function buildCertificate(user: User, attempt: QuizAttempt, displayLocale = user.locale) {
  const code = ensureCertificateCode(attempt);
  const { locale, t } = await translatorFor(displayLocale);
  const url = verifyUrl(code);
  return {
    locale,
    name: displayName(user),
    iq: attempt.iqScore,
    percentile: attempt.percentile,
    date: formatDate(attempt.createdAt, locale),
    code,
    verifyUrl: url,
    verifyUrlShort: url.replace(/^https?:\/\//, ""),
    labels: {
      title: t("certificate.pdf.title"),
      subtitle: t("certificate.pdf.subtitle"),
      certifies: t("certificate.pdf.certifies"),
      completed: t("certificate.pdf.completed"),
      percentile: t("certificate.pdf.percentile", { percentile: new Intl.NumberFormat(locale).format(attempt.percentile) }),
      date: t("certificate.pdf.date"),
      id: t("certificate.pdf.id"),
      verify: t("certificate.pdf.verify"),
      disclaimer: t("common.disclaimer"),
    },
  };
}

export type CertificateData = Awaited<ReturnType<typeof buildCertificate>>;