import crypto from "node:crypto";

// Single-admin cookie-session auth (BRD FR-7.1/FR-7.6). No buyer accounts,
// no DB-backed sessions — just a signed, httpOnly cookie. The signature is
// an HMAC-SHA256 over "<email>.<expiresAt>" keyed by AUTH_SECRET, so the
// cookie can't be forged or extended without the secret.

export const ADMIN_COOKIE_NAME = "vesper_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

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
    // Compare against itself so the operation still takes constant-ish time
    // relative to input length, without leaking the true length mismatch
    // via an early return before any crypto work.
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Verifies the ADMIN_EMAIL / ADMIN_PASSWORD credentials via constant-time compare. */
export function verifyAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = process.env.ADMIN_EMAIL ?? "";
  const expectedPassword = process.env.ADMIN_PASSWORD ?? "";
  if (!expectedEmail || !expectedPassword) return false;
  const emailOk = timingSafeEqualStr(email.trim().toLowerCase(), expectedEmail.trim().toLowerCase());
  const passwordOk = timingSafeEqualStr(password, expectedPassword);
  return emailOk && passwordOk;
}

export type AdminSession = { email: string; expiresAt: number };

// The payload is base64url-encoded before signing/joining so that "." can be
// used as an unambiguous delimiter between payload and signature — emails
// routinely contain dots (e.g. "admin@vesper.test"), and base64url/hex
// alphabets never do.
function encodePayload(email: string, expiresAt: number): string {
  return Buffer.from(JSON.stringify({ email, expiresAt }), "utf8").toString("base64url");
}

function decodePayload(encoded: string): { email: string; expiresAt: number } | null {
  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(json);
    if (typeof parsed?.email === "string" && typeof parsed?.expiresAt === "number") {
      return { email: parsed.email, expiresAt: parsed.expiresAt };
    }
    return null;
  } catch {
    return null;
  }
}

/** Builds a signed cookie value for the given admin email. */
export function createSessionToken(email: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = encodePayload(email, expiresAt);
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

/** Verifies a session cookie value, returning the session if valid & unexpired. */
export function verifySessionToken(token: string | undefined | null): AdminSession | null {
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

export const SESSION_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;
