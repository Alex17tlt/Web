// Shared by server and browser code: keep this file free of server-only imports.
export const CANCEL_REASONS = ["too_expensive", "only_result", "not_useful", "no_time", "technical", "other"] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];
