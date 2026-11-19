import { jwtVerify, SignJWT } from "jose";

export type TokenPurpose = "session" | "login";

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters");
  return new TextEncoder().encode(secret);
}

export async function signToken(userId: string, tokenVersion: number, purpose: TokenPurpose, expiresIn: string) {
  return new SignJWT({ tv: tokenVersion, p: purpose })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey());
}

export async function verifyToken(token: string, purpose: TokenPurpose) {
  const key = secretKey();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (payload.p !== purpose || !payload.sub || typeof payload.tv !== "number") return null;
    return { userId: payload.sub, tokenVersion: payload.tv };
  } catch {
    return null;
  }
}