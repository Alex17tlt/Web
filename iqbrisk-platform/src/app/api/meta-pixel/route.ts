import { isTestStoredFlow, TEST_ANALYTICS_FLOW } from "@/lib/test-flows";

/** Serves the Meta pixel ID (from META_PIXEL_ID or META_PIXEL_ID_ZHENYA) to the static pages in /public as `window.META_PIXEL_ID`. */
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const url = new URL(req.url);
  const flow = url.searchParams.get("flow")?.toLowerCase() || url.searchParams.get("channel")?.toLowerCase();
  const isZhenya = flow === TEST_ANALYTICS_FLOW || flow === "zhenya" || isTestStoredFlow(flow);
  const rawId = isZhenya ? (process.env.META_PIXEL_ID_ZHENYA ?? "") : (process.env.META_PIXEL_ID ?? "");
  const id = rawId.replace(/\D/g, "");
  return new Response(`window.META_PIXEL_ID=${JSON.stringify(id)};`, {
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
