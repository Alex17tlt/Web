/** Serves the Meta pixel ID (from META_PIXEL_ID or META_PIXEL_ID_ZHENYA) to the static pages in /public as `window.META_PIXEL_ID`. */
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const url = new URL(req.url);
  const flow = url.searchParams.get("flow")?.toLowerCase() || url.searchParams.get("channel")?.toLowerCase();
  const isZhenya = flow === "test" || flow === "default" || flow === "zhenya" || flow === "horizon" || flow === "circles" || flow === "triangles";
  const rawId = isZhenya ? (process.env.META_PIXEL_ID_ZHENYA ?? "") : (process.env.META_PIXEL_ID ?? "");
  const id = rawId.replace(/\D/g, "");
  return new Response(`window.META_PIXEL_ID=${JSON.stringify(id)};`, {
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
