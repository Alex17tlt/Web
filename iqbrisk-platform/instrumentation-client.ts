import posthog from "posthog-js"

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim()

if (token && host) {
  const isFunnel = typeof window !== "undefined" && window.location.pathname.startsWith("/funnel")

  posthog.init(token, {
    api_host: host,
    ui_host: host.replace(".i.posthog.com", ".posthog.com"),
    defaults: "2026-08-30",
    capture_exceptions: true,
    tracing_headers: [window.location.hostname],
    debug: process.env.NODE_ENV === "development",
    disable_session_recording: isFunnel,
  })

  if (isFunnel && typeof posthog.stopSessionRecording === "function") {
    posthog.stopSessionRecording()
  }
} else if (process.env.NODE_ENV === "development") {
  const missingVariable = token
    ? "NEXT_PUBLIC_POSTHOG_HOST"
    : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"

  console.error(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`
  )
}
