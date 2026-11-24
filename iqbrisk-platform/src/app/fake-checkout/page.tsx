import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { checkouts } from "@/db/schema";
import { config, quizCancelUrl } from "@/lib/config";
import { formatMoney } from "@/lib/format";

type Props = { searchParams: Promise<{ ref?: string }> };

/** Dev-only stand-in for the payment provider's hosted checkout page. */
export default async function FakeCheckoutPage({ searchParams }: Props) {
  if (config.paymentProvider !== "fake") notFound();
  const { ref } = await searchParams;
  const checkout = ref ? db.select().from(checkouts).where(eq(checkouts.id, ref)).get() : undefined;
  if (!checkout) notFound();

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-600">Fake checkout · dev only</p>
        <h1 className="text-2xl font-bold">Pay {formatMoney(checkout.amountCents, checkout.currency, "en")}</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">{checkout.email}</p>
        <form action="/api/payments/fake/pay" method="post">
          <input type="hidden" name="ref" value={checkout.id} />
          <button className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700">
            Simulate successful payment
          </button>
        </form>
        <a href={checkout.kind === "report" ? "/upsell" : quizCancelUrl()} className="mt-4 block text-center text-sm text-slate-500 underline">
          Cancel and return to the quiz
        </a>
      </div>
    </main>
  );
}