import "server-only";
import crypto from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Rate limiting for the auth forms, stored in Postgres.
//
// Why Postgres and not a Map in memory: on Vercel the app runs as many short-lived
// copies (serverless functions). Each copy would have its own Map, and a cold start
// would wipe it, so an attacker would keep getting fresh counters. The database is
// the one place every copy shares.
//
// Algorithm: fixed window. Time is cut into blocks of `windowSeconds` (e.g. 10:00-10:15,
// 10:15-10:30). Each (rule, key, block) has one counter row. Every attempt adds 1;
// once the counter is over `limit`, attempts are refused until the next block starts.
// Known weak spot: a burst at the edge (5 at 10:14 + 5 at 10:15) gets 2x the limit
// in a short time. Still far too slow for brute-forcing a password.
// ---------------------------------------------------------------------------

export type RateLimitRule = {
  /** Part of the row id, so two rules never share a counter. */
  name: string;
  /** How many attempts are allowed per window. Attempt number limit + 1 is refused. */
  limit: number;
  windowSeconds: number;
};

const MINUTES = 60;
const HOUR = 60 * MINUTES;

export const RATE_LIMITS = {
  /** One email from one IP: stops guessing one account's password. Reset on success. */
  loginPerIpAndEmail: { name: "login:ip+email", limit: 5, windowSeconds: 15 * MINUTES },
  /** One IP, any email: stops trying many accounts (credential stuffing). Never reset. */
  loginPerIp: { name: "login:ip", limit: 20, windowSeconds: 15 * MINUTES },
  /** Stops mass account creation (each one hashes a password and sends an email). */
  signupPerIp: { name: "signup:ip", limit: 5, windowSeconds: HOUR },
  /** Stops one IP from sending reset emails to many addresses. */
  forgotPerIp: { name: "forgot:ip", limit: 5, windowSeconds: HOUR },
  /** Stops anyone from flooding one person's inbox with reset emails. */
  forgotPerEmail: { name: "forgot:email", limit: 3, windowSeconds: HOUR },
  /** Single admin account, so IP is the useful key. Reset on success. */
  adminLoginPerIp: { name: "admin-login:ip", limit: 5, windowSeconds: 15 * MINUTES },
} satisfies Record<string, RateLimitRule>;

export type RateLimitResult = {
  allowed: boolean;
  /** This attempt's number within the current window (1 = first). */
  count: number;
  /** Seconds until the window ends and the counter starts again. */
  retryAfterSeconds: number;
};

/**
 * The row id for a rule + key in the window that contains `now`.
 * The key (an IP or email) is hashed so the table never holds raw emails or IPs,
 * and every id has the same length however long the input is.
 */
function bucket(rule: RateLimitRule, key: string, now: Date) {
  const windowMs = rule.windowSeconds * 1000;
  const windowStart = Math.floor(now.getTime() / windowMs) * windowMs;
  const keyHash = crypto.createHash("sha256").update(key).digest("hex").slice(0, 32);
  return {
    id: `${rule.name}:${keyHash}:${windowStart}`,
    expiresAt: new Date(windowStart + windowMs),
  };
}

/**
 * Counts one attempt and says whether it's allowed.
 *
 * It counts FIRST and checks after, in a single atomic statement. Prisma turns this
 * upsert into `INSERT ... ON CONFLICT (id) DO UPDATE SET count = count + 1 RETURNING *`,
 * so 20 attempts arriving at the same instant get the numbers 1..20, each exactly once.
 * Reading the count first and adding 1 later would let them all read "4" and slip
 * through: the same check-then-act race as the overselling bug in Phase 3.
 */
export async function hitRateLimit(rule: RateLimitRule, key: string, now = new Date()): Promise<RateLimitResult> {
  const { id, expiresAt } = bucket(rule, key, now);

  const row = await prisma.rateLimit.upsert({
    where: { id },
    create: { id, count: 1, expiresAt },
    update: { count: { increment: 1 } },
  });

  // Old windows' rows are never read again. Delete them on about 1 attempt in 100,
  // so the table stays small without needing a cron job. The expiresAt index makes it cheap.
  if (Math.random() < 0.01) {
    await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } });
  }

  return {
    allowed: row.count <= rule.limit,
    count: row.count,
    retryAfterSeconds: Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / 1000)),
  };
}

/**
 * Checks several rules for one attempt (e.g. per IP+email AND per IP).
 * Every rule counts the attempt; it's refused if any rule is over its limit.
 */
export async function hitRateLimits(
  checks: { rule: RateLimitRule; key: string }[],
  now = new Date(),
): Promise<RateLimitResult> {
  const results = await Promise.all(checks.map(({ rule, key }) => hitRateLimit(rule, key, now)));
  const refused = results.filter((r) => !r.allowed);
  if (refused.length === 0) return results[0];
  // Tell the user the longest wait among the rules that refused.
  return refused.reduce((a, b) => (b.retryAfterSeconds > a.retryAfterSeconds ? b : a));
}

/**
 * Clears a counter, e.g. after a successful login, so a user who mistyped their
 * password 4 times and then got it right starts again from 0.
 * Only reset counters that belong to the person who just proved who they are:
 * resetting the per-IP login counter would let an attacker log into their own
 * account every 4th try to keep the IP counter at 0.
 */
export async function resetRateLimit(rule: RateLimitRule, key: string, now = new Date()) {
  await prisma.rateLimit.deleteMany({ where: { id: bucket(rule, key, now).id } });
}

/**
 * The client's IP, from the request headers.
 *
 * Behind Vercel (or any reverse proxy), the TCP connection comes from the proxy, so
 * the real client IP is in `x-forwarded-for` ("client, proxy1, proxy2"). We take the
 * first entry. That's only trustworthy because Vercel overwrites this header with
 * the real client IP; a client can send its own fake one, and if the app ran with no
 * proxy in front, it could change it on every request to get fresh counters.
 * `x-real-ip` is a fallback some proxies set instead.
 */
export function clientIpFrom(h: Headers): string {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || "unknown";
}

/** The current request's client IP (only works inside a server action or route). */
export async function getClientIp(): Promise<string> {
  return clientIpFrom(await headers());
}

/** Whole minutes to show the user ("try again in 12 minutes"), at least 1. */
export function waitMinutes(retryAfterSeconds: number): number {
  return Math.max(1, Math.ceil(retryAfterSeconds / 60));
}
