import { beforeEach, describe, expect, it, vi } from "vitest";

// Tests the real loginAction end to end, with the outside world faked:
// - next/headers: the request's IP header and the cookie store
// - next/navigation: redirect() throws in Next.js (that's how it stops the action),
//   so the fake throws too, carrying the URL, and the test reads where it went
// - the database: one user row, and the RateLimit table
const fake = vi.hoisted(() => {
  const rateRows = new Map<string, { id: string; count: number; expiresAt: Date }>();
  const state = { ip: "203.0.113.7", cookiesSet: [] as string[] };

  class Redirect extends Error {
    constructor(public url: string) {
      super(`redirect ${url}`);
    }
  }

  const prisma = {
    user: {
      findUnique: async ({ where }: { where: { email: string } }) =>
        where.email === "buyer@example.com" ? { id: "user_1", email: where.email, passwordHash: "hash" } : null,
    },
    rateLimit: {
      upsert: async ({ where, create }: { where: { id: string }; create: { id: string; count: number; expiresAt: Date } }) => {
        const row = rateRows.get(where.id);
        if (row) {
          row.count += 1;
          return { ...row };
        }
        rateRows.set(create.id, { ...create });
        return { ...create };
      },
      deleteMany: async ({ where }: { where: { id?: string } }) => {
        const existed = where.id ? rateRows.delete(where.id) : false;
        return { count: existed ? 1 : 0 };
      },
    },
  };

  return { rateRows, state, Redirect, prisma };
});

vi.mock("@/lib/prisma", () => ({ prisma: fake.prisma }));
vi.mock("@/lib/password", () => ({
  verifyPassword: async (password: string) => password === "right-password",
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": `${fake.state.ip}, 10.0.0.1` }),
  cookies: async () => ({ set: (name: string) => fake.state.cookiesSet.push(name), delete: () => {} }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new fake.Redirect(url);
  },
}));

import { loginAction } from "./actions";

/** Submits the login form and returns the URL it redirected to. */
async function login(email: string, password: string): Promise<string> {
  const form = new FormData();
  form.set("email", email);
  form.set("password", password);
  form.set("next", "/account");
  try {
    await loginAction(form);
  } catch (e) {
    if (e instanceof fake.Redirect) return e.url;
    throw e;
  }
  throw new Error("loginAction finished without redirecting");
}

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", "test-secret-at-least-32-characters-long!!");
  fake.rateRows.clear();
  fake.state.ip = "203.0.113.7";
  fake.state.cookiesSet = [];
});

describe("loginAction rate limiting", () => {
  it("refuses the 6th rapid attempt with a clear message, not a crash", async () => {
    const urls = [];
    for (let i = 0; i < 6; i++) urls.push(await login("buyer@example.com", "wrong"));

    expect(urls.slice(0, 5)).toEqual(Array(5).fill("/login?error=1"));
    expect(urls[5]).toMatch(/^\/login\?error=rate&wait=\d+$/);
  });

  it("refuses the 6th attempt even with the right password (no guessing past the limit)", async () => {
    for (let i = 0; i < 5; i++) await login("buyer@example.com", "wrong");

    expect(await login("buyer@example.com", "right-password")).toMatch(/error=rate/);
    expect(fake.state.cookiesSet).toEqual([]); // no session cookie
  });

  it("a successful login resets that email's counter", async () => {
    for (let i = 0; i < 4; i++) await login("buyer@example.com", "wrong");
    expect(await login("buyer@example.com", "right-password")).toBe("/account");

    // 5 more wrong tries are allowed again before the limit kicks in.
    for (let i = 0; i < 5; i++) expect(await login("buyer@example.com", "wrong")).toBe("/login?error=1");
    expect(await login("buyer@example.com", "wrong")).toMatch(/error=rate/);
  });

  it("an attacker on another IP can't lock the real user out", async () => {
    fake.state.ip = "198.51.100.66";
    for (let i = 0; i < 6; i++) await login("buyer@example.com", "wrong");

    fake.state.ip = "203.0.113.7";
    expect(await login("buyer@example.com", "right-password")).toBe("/account");
  });

  it("one IP trying many emails is stopped after 20 attempts", async () => {
    for (let n = 1; n <= 20; n++) expect(await login(`guess${n}@example.com`, "pw")).toBe("/login?error=1");
    expect(await login("guess21@example.com", "pw")).toMatch(/error=rate/);
  });
});
