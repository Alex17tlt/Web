import { z } from "zod";

export const UTM_KEYS = [
  "source",
  "medium",
  "campaign",
  "content",
  "adset_id",
  "campaign_id",
  "ad_id",
  "placement",
] as const;

export const UTM_MAX_VALUE_LENGTH = 300;
const UTM_KEY_PATTERN = /^[a-z0-9_]{1,64}$/;
const UTM_MAX_KEYS = 20;

export const UtmSchema = z.record(z.string().max(64), z.string().max(1000)).optional();

/**
 * Normalizes a UTM map from the quiz client or DB: keeps non-empty trimmed strings
 * under safe snake_case keys, capped in count and length so a long Meta ad/campaign
 * name never breaks quiz completion, lead capture, or checkout.
 */
export function cleanUtm(raw: Record<string, string> | null | undefined): Record<string, string> | null {
  if (!raw || typeof raw !== "object") return null;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (count >= UTM_MAX_KEYS) break;
    if (!UTM_KEY_PATTERN.test(key) || typeof value !== "string") continue;
    const trimmed = value.trim().slice(0, UTM_MAX_VALUE_LENGTH);
    if (!trimmed) continue;
    out[key] = trimmed;
    count += 1;
  }
  return count > 0 ? out : null;
}

/** Flattens stored UTM keys into `utm_*` properties for server-side analytics events. */
export function utmEventProps(utm: Record<string, string> | null | undefined): Record<string, string> {
  if (!utm) return {};
  const props: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = utm[key];
    if (value) props[`utm_${key}`] = value;
  }
  return props;
}
