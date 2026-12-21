import "server-only";

/**
 * Short-lived cache for expensive analytics reports. Analytics numbers may lag
 * behind new events by up to TTL_MS; one process keeps its own copy.
 */
const TTL_MS = 45_000;
const MAX_ENTRIES = 128;

type Entry = { expires: number; value: unknown };

const cache = new Map<string, Entry>();

/** Builds a stable key from a report name and its normalized parameters. */
export function analyticsKey(name: string, ...parts: (string | number | null | undefined | Date)[]): string {
  return [
    name,
    ...parts.map((part) =>
      part instanceof Date ? String(part.getTime()) : part == null ? "" : String(part),
    ),
  ].join("|");
}

/**
 * Returns the cached value for `key`, or computes and stores it. Report
 * computation is synchronous (better-sqlite3), so concurrent requests cannot
 * overlap on the same key. Errors are never cached.
 */
export function cachedAnalytics<T>(key: string, compute: () => T): T {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expires > now) return hit.value as T;

  try {
    const value = compute();
    cache.delete(key);
    if (cache.size >= MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, { expires: now + TTL_MS, value });
    return value;
  } catch (err) {
    cache.delete(key);
    throw err;
  }
}
