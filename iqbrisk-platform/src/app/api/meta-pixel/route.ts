/** Serves the Meta pixel ID (from META_PIXEL_ID) to the static pages in /public as `window.META_PIXEL_ID`. */
export const dynamic = "force-dynamic";

export function GET() {
  const id = (process.env.META_PIXEL_ID ?? "").replace(/\D/g, "");
  return new Response(`window.META_PIXEL_ID=${JSON.stringify(id)};`, {
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
