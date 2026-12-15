import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { hitRateLimit, resetRateLimit } from "@/lib/rate-limit";

// ---------------------------------------------------------------------------
// Integration tests: real Postgres (Neon test branch, `npm run test:int`).
// The question the in-memory fake can't answer: if many attempts arrive at the
// same instant, can any of them slip past the limit?
// ---------------------------------------------------------------------------

// A unique rule name per run, so we only touch (and delete) rows this run created.
const RUN = `int-${Date.now().toString(36)}`;
const rule = (suffix: string, limit = 5) => ({ name: `${RUN}-${suffix}`, limit, windowSeconds: 15 * 60 });

afterAll(async () => {
  await prisma.rateLimit.deleteMany({ where: { id: { startsWith: RUN } } });
});

describe("hitRateLimit on real Postgres", () => {
  it("20 attempts at the same instant: exactly 5 allowed, each gets a different number", async () => {
    const r = rule("burst");
    const results = await Promise.all(Array.from({ length: 20 }, () => hitRateLimit(r, "203.0.113.7")));

    expect(results.filter((x) => x.allowed)).toHaveLength(5);
    // Counts 1..20, each exactly once: no two attempts read the same old value
    // (which is what a read-then-write counter would do under load).
    expect(results.map((x) => x.count).sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));

    const rows = await prisma.rateLimit.findMany({ where: { id: { startsWith: r.name } } });
    expect(rows).toHaveLength(1);
    expect(rows[0].count).toBe(20);
  });

  it("the very first attempts racing to create the row don't crash", async () => {
    // If Prisma did "SELECT, then INSERT or UPDATE" instead of one INSERT ... ON CONFLICT,
    // two first attempts would both try to INSERT and one would fail with a
    // unique-constraint error (P2002). Fresh key every time, so the row doesn't exist yet.
    for (let round = 0; round < 3; round++) {
      const r = rule(`create-${round}`);
      const results = await Promise.all(Array.from({ length: 10 }, () => hitRateLimit(r, "198.51.100.1")));
      expect(results.map((x) => x.count).sort((a, b) => a - b)).toEqual(Array.from({ length: 10 }, (_, i) => i + 1));
    }
  });

  it("reset deletes the counter, so the next attempt is number 1 again", async () => {
    const r = rule("reset");
    for (let i = 0; i < 6; i++) await hitRateLimit(r, "a@example.com");
    await resetRateLimit(r, "a@example.com");

    expect(await hitRateLimit(r, "a@example.com")).toMatchObject({ allowed: true, count: 1 });
  });
});
