import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory fake of the one table the limiter uses (RateLimit). Like the real
// upsert, it creates the row with count 1 or adds 1 to an existing one.
// It runs one call at a time, so it can't show races: rate-limit.int.test.ts does that.
const fake = vi.hoisted(() => {
  const rows = new Map<string, { id: string; count: number; expiresAt: Date }>();
  const client = {
    rateLimit: {
      upsert: async ({
        where,
        create,
      }: {
        where: { id: string };
        create: { id: string; count: number; expiresAt: Date };
        update: { count: { increment: number } };
      }) => {
        const row = rows.get(where.id);
        if (row) {
          row.count += 1;
          return { ...row };
        }
        rows.set(create.id, { ...create });
        return { ...create };
      },
      deleteMany: async ({ where }: { where: { id?: string; expiresAt?: { lt: Date } } }) => {
        let count = 0;
        for (const [id, row] of rows) {
          if ((where.id && id === where.id) || (where.expiresAt && row.expiresAt < where.expiresAt.lt)) {
            rows.delete(id);
            count += 1;
          }
        }
        return { count };
      },
    },
  };
  return { rows, client };
});

vi.mock("@/lib/prisma", () => ({ prisma: fake.client }));

import { clientIpFrom, hitRateLimit, hitRateLimits, resetRateLimit, waitMinutes } from "@/lib/rate-limit";
import { tooManyAttemptsMessage } from "@/lib/rate-limit-message";

const rule = { name: "test", limit: 5, windowSeconds: 15 * 60 };
// 10:00:00 UTC: the start of a 15-minute window, so the arithmetic is easy to read.
const t0 = new Date("2026-12-15T10:00:00Z");
const at = (minutes: number) => new Date(t0.getTime() + minutes * 60_000);

beforeEach(() => fake.rows.clear());

describe("hitRateLimit (fixed window)", () => {
  it("allows 5 attempts and refuses the 6th", async () => {
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await hitRateLimit(rule, "1.2.3.4", at(1)));

    expect(results.map((r) => r.allowed)).toEqual([true, true, true, true, true, false]);
    expect(results.map((r) => r.count)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("says how long until the window ends", async () => {
    const r = await hitRateLimit(rule, "1.2.3.4", at(3)); // window is 10:00-10:15
    expect(r.retryAfterSeconds).toBe(12 * 60);
  });

  it("starts again from 0 in the next window", async () => {
    for (let i = 0; i < 6; i++) await hitRateLimit(rule, "1.2.3.4", at(14));
    expect((await hitRateLimit(rule, "1.2.3.4", at(14))).allowed).toBe(false);

    const next = await hitRateLimit(rule, "1.2.3.4", at(15)); // 10:15, a new window
    expect(next).toMatchObject({ allowed: true, count: 1 });
  });

  it("keeps a separate counter per key and per rule", async () => {
    for (let i = 0; i < 6; i++) await hitRateLimit(rule, "1.2.3.4", at(1));

    expect((await hitRateLimit(rule, "5.6.7.8", at(1))).allowed).toBe(true);
    expect((await hitRateLimit({ ...rule, name: "other" }, "1.2.3.4", at(1))).allowed).toBe(true);
  });

  it("never stores the raw key (IPs and emails are hashed)", async () => {
    await hitRateLimit(rule, "someone@example.com", at(1));
    const [id] = [...fake.rows.keys()];
    expect(id).not.toContain("someone");
    expect(id.startsWith("test:")).toBe(true);
  });
});

describe("hitRateLimits (several rules for one attempt)", () => {
  const pairRule = { name: "pair", limit: 5, windowSeconds: 15 * 60 };
  const ipRule = { name: "ip", limit: 20, windowSeconds: 15 * 60 };

  it("refuses when any one rule is over its limit", async () => {
    // Same IP, same email, 6 times: the pair rule (5) refuses, the IP rule (20) doesn't.
    let last;
    for (let i = 0; i < 6; i++) {
      last = await hitRateLimits(
        [
          { rule: pairRule, key: "1.2.3.4|a@x.com" },
          { rule: ipRule, key: "1.2.3.4" },
        ],
        at(1),
      );
    }
    expect(last!.allowed).toBe(false);
  });

  it("the per-IP rule catches one IP trying many different emails", async () => {
    const attempt = (n: number) =>
      hitRateLimits(
        [
          { rule: pairRule, key: `1.2.3.4|user${n}@x.com` },
          { rule: ipRule, key: "1.2.3.4" },
        ],
        at(1),
      );
    for (let n = 1; n <= 20; n++) expect((await attempt(n)).allowed).toBe(true);
    expect((await attempt(21)).allowed).toBe(false);
  });
});

describe("resetRateLimit", () => {
  it("clears that counter only", async () => {
    for (let i = 0; i < 5; i++) {
      await hitRateLimit(rule, "a", at(1));
      await hitRateLimit(rule, "b", at(1));
    }
    await resetRateLimit(rule, "a", at(2));

    expect((await hitRateLimit(rule, "a", at(2))).count).toBe(1);
    expect((await hitRateLimit(rule, "b", at(2))).allowed).toBe(false);
  });
});

describe("clientIpFrom", () => {
  it("takes the first address in x-forwarded-for (the client; the rest are proxies)", () => {
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });
  it("falls back to x-real-ip, then 'unknown'", () => {
    expect(clientIpFrom(new Headers({ "x-real-ip": "203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });
});

describe("messages", () => {
  it("rounds the wait up to whole minutes", () => {
    expect(waitMinutes(1)).toBe(1);
    expect(waitMinutes(61)).toBe(2);
    expect(waitMinutes(900)).toBe(15);
  });
  it("only trusts a sensible number from the URL", () => {
    expect(tooManyAttemptsMessage("12")).toBe("Too many attempts. Please try again in 12 minutes.");
    expect(tooManyAttemptsMessage("1")).toBe("Too many attempts. Please try again in 1 minute.");
    expect(tooManyAttemptsMessage("<script>")).toBe("Too many attempts. Please try again in a few minutes.");
    expect(tooManyAttemptsMessage("99999")).toBe("Too many attempts. Please try again in a few minutes.");
    expect(tooManyAttemptsMessage(undefined)).toBe("Too many attempts. Please try again in a few minutes.");
  });
});
