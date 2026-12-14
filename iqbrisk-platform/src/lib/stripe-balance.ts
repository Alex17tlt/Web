import "server-only";
import Stripe from "stripe";
import { config } from "@/lib/config";
import { toUsdCents } from "@/lib/funnel";
import { stripe } from "@/lib/payments/stripe";
import { parseStripeBalance, type BalanceSnapshot, type ParsedBalance } from "@/lib/revenue-metrics";

const CACHE_MS = 60_000;

export type StripeBalanceResult = { status: "unavailable" } | ({ status: "ready" } & ParsedBalance);

let cached: { expires: number; value: Extract<StripeBalanceResult, { status: "ready" }> } | null = null;

/** Live account balance. Cached for a minute. Does not change the Stripe client used by webhooks. */
export async function loadStripeBalance(): Promise<StripeBalanceResult> {
  if (!config.stripe.secretKey) return { status: "unavailable" };
  if (cached && cached.expires > Date.now()) return cached.value;
  try {
    const balance = await stripe().balance.retrieve({}, { apiVersion: Stripe.API_VERSION });
    const value: Extract<StripeBalanceResult, { status: "ready" }> = {
      status: "ready",
      ...parseStripeBalance(balance as unknown as BalanceSnapshot, toUsdCents),
    };
    cached = { expires: Date.now() + CACHE_MS, value };
    return value;
  } catch (err) {
    console.error("[stripe-balance] retrieve failed", err);
    return { status: "unavailable" };
  }
}
