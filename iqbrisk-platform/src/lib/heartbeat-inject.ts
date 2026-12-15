const TAG = '<script src="/heartbeat.js" defer></script>';

/** Adds the time-tracking script to a standalone HTML page (tests and courses live outside the platform layout). */
export function withHeartbeat(html: string): string {
  if (html.includes("/heartbeat.js")) return html;
  const i = html.lastIndexOf("</body>");
  return i === -1 ? html + TAG : html.slice(0, i) + TAG + html.slice(i);
}
