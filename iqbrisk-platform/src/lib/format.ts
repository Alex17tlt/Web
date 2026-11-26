/** Stripe minor units per major unit. JPY is 1 (¥100 is 100); USD and EUR are 100. */
export function minorPerMajor(currency: string) {
  try {
    const digits = new Intl.NumberFormat("en", { style: "currency", currency: currency.toUpperCase() }).resolvedOptions().maximumFractionDigits;
    return 10 ** (digits ?? 2);
  } catch {
    return 100;
  }
}

export function majorAmount(minor: number, currency: string) {
  return minor / minorPerMajor(currency);
}

export function formatMoney(minor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(majorAmount(minor, currency));
}

export function formatDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}