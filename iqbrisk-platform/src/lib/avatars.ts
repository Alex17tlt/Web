export const AVATARS = [
  { id: "a01", bg: "#4f46e5", shape: "circle" },
  { id: "a02", bg: "#0891b2", shape: "square" },
  { id: "a03", bg: "#059669", shape: "triangle" },
  { id: "a04", bg: "#d97706", shape: "diamond" },
  { id: "a05", bg: "#dc2626", shape: "hexagon" },
  { id: "a06", bg: "#7c3aed", shape: "star" },
  { id: "a07", bg: "#0f766e", shape: "circle" },
  { id: "a08", bg: "#be185d", shape: "square" },
  { id: "a09", bg: "#2563eb", shape: "triangle" },
  { id: "a10", bg: "#65a30d", shape: "diamond" },
  { id: "a11", bg: "#9333ea", shape: "hexagon" },
  { id: "a12", bg: "#334155", shape: "star" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function isAvatarId(value: string): value is AvatarId {
  return AVATARS.some((a) => a.id === value);
}

export function defaultAvatarFor(email: string): AvatarId {
  let hash = 0;
  for (const ch of email) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATARS[hash % AVATARS.length].id;
}

export function defaultUsernameFor(email: string) {
  const local = email.split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "");
  return (local || "member").slice(0, 24);
}