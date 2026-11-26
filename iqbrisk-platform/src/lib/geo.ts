import { config } from "@/lib/config";

// Countries where Stripe's local currency is EUR (incl. Bulgaria since 2026 and euro-using microstates)
const EURO_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES",
  "AD", "MC", "SM", "VA", "ME", "XK",
]);

const FALLBACK_HEADERS = ["cloudfront-viewer-country", "cf-ipcountry", "x-country-code"];

/** Visitor country from the CDN header (or DEV_COUNTRY locally). null = unknown. */
export function countryFrom(headers: Headers): string | null {
  if (config.devCountry) return config.devCountry.toUpperCase();
  for (const name of [config.geoHeader, ...FALLBACK_HEADERS]) {
    const value = headers.get(name)?.trim().toUpperCase();
    if (value && /^[A-Z]{2}$/.test(value) && value !== "XX") return value;
  }
  return null;
}

export type Currency = "EUR" | "USD" | "JPY";

export function currencyFor(country: string | null): Currency {
  if (country === "JP") return "JPY";
  return country && EURO_COUNTRIES.has(country) ? "EUR" : "USD";
}
