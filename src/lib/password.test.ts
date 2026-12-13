import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("hashPassword / verifyPassword", () => {
  it("verifies the correct password", async () => {
    const stored = await hashPassword("correct horse battery staple");
    expect(await verifyPassword("correct horse battery staple", stored)).toBe(true);
  });

  it("rejects a wrong password, even one that differs by one character", async () => {
    const stored = await hashPassword("hunter2");
    expect(await verifyPassword("hunter3", stored)).toBe(false);
    expect(await verifyPassword("Hunter2", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("stores 'scrypt:N:r:p:salt:hash' and never the plain password", async () => {
    const stored = await hashPassword("hunter2");
    // 16-byte salt = 32 hex chars, 64-byte key = 128 hex chars.
    expect(stored).toMatch(/^scrypt:16384:8:1:[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(stored).not.toContain("hunter2");
  });

  it("uses a fresh random salt, so the same password gives different hashes", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a).not.toBe(b);
    // ...and both still verify.
    expect(await verifyPassword("same password", a)).toBe(true);
    expect(await verifyPassword("same password", b)).toBe(true);
  });

  it("still verifies old hashes made with different cost settings", async () => {
    // The params live inside the stored string, so raising N later must not lock out
    // existing users. Build a hash by hand with a lower N to prove it.
    const salt = crypto.randomBytes(16);
    const key = crypto.scryptSync("old password", salt, 64, { N: 1024, r: 8, p: 1 });
    const oldStored = `scrypt:1024:8:1:${salt.toString("hex")}:${key.toString("hex")}`;
    expect(await verifyPassword("old password", oldStored)).toBe(true);
    expect(await verifyPassword("wrong password", oldStored)).toBe(false);
  });

  it("returns false (does not throw) for stored values in the wrong format", async () => {
    for (const bad of ["", "plaintext", "bcrypt:16384:8:1:aa:bb", "scrypt:16384:8:1:aa"]) {
      expect(await verifyPassword("anything", bad)).toBe(false);
    }
  });

  it("rejects a stored hash that was tampered with", async () => {
    const stored = await hashPassword("hunter2");
    const lastChar = stored.at(-1) === "0" ? "1" : "0";
    const tampered = stored.slice(0, -1) + lastChar;
    expect(await verifyPassword("hunter2", tampered)).toBe(false);
  });
});
