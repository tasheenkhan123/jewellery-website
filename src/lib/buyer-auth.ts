import crypto from "node:crypto";

// Buyer session — stateless signed cookie mirroring auth.ts's admin session
// mechanism (same HMAC-over-base64url-JSON shape, same AUTH_SECRET), but
// keyed by userId instead of email, and with no plaintext-credential
// compare here: login verifies against a DB-stored password hash (see
// password.ts) rather than an env var.

export const BUYER_COOKIE_NAME = "vesper_buyer_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days — buyer convenience over admin's 7-day ops session

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "AUTH_SECRET is not set. Add it to your .env (see .env.example)."
    );
  }
  return secret;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("hex");
}

/** Constant-time string compare that tolerates unequal lengths safely. */
function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Guards against open redirects via a `next` form/query param — only same-site paths are honored. */
export function safeNextPath(next: string | null | undefined, fallback = "/account"): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return fallback;
}

export type BuyerSession = { userId: string; expiresAt: number };

function encodePayload(userId: string, expiresAt: number): string {
  return Buffer.from(JSON.stringify({ userId, expiresAt }), "utf8").toString("base64url");
}

function decodePayload(encoded: string): { userId: string; expiresAt: number } | null {
  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(json);
    if (typeof parsed?.userId === "string" && typeof parsed?.expiresAt === "number") {
      return { userId: parsed.userId, expiresAt: parsed.expiresAt };
    }
    return null;
  } catch {
    return null;
  }
}

/** Builds a signed cookie value for the given buyer userId. */
export function createBuyerSessionToken(userId: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = encodePayload(userId, expiresAt);
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

/** Verifies a session cookie value, returning the session if valid & unexpired. */
export function verifyBuyerSessionToken(token: string | undefined | null): BuyerSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  let expectedSignature: string;
  try {
    expectedSignature = sign(payload);
  } catch {
    return null;
  }
  if (!timingSafeEqualStr(signature, expectedSignature)) return null;
  const decoded = decodePayload(payload);
  if (!decoded) return null;
  if (Date.now() > decoded.expiresAt) return null;
  return decoded;
}

export const BUYER_SESSION_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;
