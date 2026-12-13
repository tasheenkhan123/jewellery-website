import { afterEach, describe, expect, it, vi } from "vitest";

// orders.ts imports the real Prisma client, which needs DATABASE_URL. This test never
// touches the database, so replace that module with an empty stand-in.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { generateOrderNumber } from "@/lib/orders";

describe("generateOrderNumber", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("looks like V- followed by uppercase letters and digits", () => {
    expect(generateOrderNumber()).toMatch(/^V-[0-9A-Z]+$/);
  });

  it("is the timestamp in base 36, then 4 random hex characters", () => {
    // Freeze the clock so the time part is predictable.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-13T12:00:00.000Z"));
    const timePart = Date.now().toString(36).toUpperCase();

    const number = generateOrderNumber();
    expect(number).toMatch(new RegExp(`^V-${timePart}[0-9A-F]{4}$`));
  });

  it("is short enough to read out over the phone", () => {
    // 8 base-36 time chars (enough until the year 2059) + 4 random = 14 with the prefix.
    expect(generateOrderNumber()).toHaveLength(14);
  });

  it("sorts later orders after earlier ones", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-13T12:00:00.000Z"));
    const earlier = generateOrderNumber();
    vi.setSystemTime(new Date("2026-12-13T12:00:01.000Z"));
    const later = generateOrderNumber();
    expect(later > earlier).toBe(true);
  });
});
