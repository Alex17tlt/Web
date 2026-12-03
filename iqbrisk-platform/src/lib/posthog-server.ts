import { PostHog } from "posthog-node";

type ServerEvent = {
  request?: Request;
  distinctId?: string;
  event: string;
  properties?: Record<string, boolean | number | string | undefined>;
};

let client: PostHog | null = null;
let hasWarnedMissingConfiguration = false;

function getPostHogClient() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim().replace(/\/$/, "");

  if (!token || !host) {
    if (!hasWarnedMissingConfiguration && process.env.NODE_ENV !== "production") {
      hasWarnedMissingConfiguration = true;
      const missingVariable = token ? "NEXT_PUBLIC_POSTHOG_HOST" : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
    return null;
  }

  if (!client) {
    client = new PostHog(token, {
      host,
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: true,
    });
  }

  return client;
}

export async function captureServerEvent({ request, distinctId, event, properties }: ServerEvent) {
  const posthog = getPostHogClient();
  if (!posthog) return;

  const tracedDistinctId = request?.headers.get("x-posthog-distinct-id")?.trim();
  const tracedSessionId = request?.headers.get("x-posthog-session-id")?.trim();
  const context = {
    ...(distinctId || tracedDistinctId ? { distinctId: distinctId ?? tracedDistinctId } : {}),
    ...(tracedSessionId ? { sessionId: tracedSessionId } : {}),
  };

  await posthog
    .withContext(context, async () => {
      posthog.capture({ event, properties });
      await posthog.flush().catch(() => {});
    })
    .catch(() => {});
}
