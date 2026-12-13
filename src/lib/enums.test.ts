import { describe, expect, it } from "vitest";
import { isEnumValue } from "@/lib/enums";
import { Category, FulfillmentStatus } from "@/generated/prisma/enums";

describe("isEnumValue", () => {
  it("accepts every real value of the enum", () => {
    for (const value of Object.values(Category)) {
      expect(isEnumValue(Category, value)).toBe(true);
    }
  });

  it("rejects typos and wrong casing (the 'Shiped' problem from Phase 1)", () => {
    expect(isEnumValue(FulfillmentStatus, "Shiped")).toBe(false);
    expect(isEnumValue(FulfillmentStatus, "shipped")).toBe(false); // real value is "Shipped"
    expect(isEnumValue(Category, "")).toBe(false);
  });

  it("rejects anything that is not a string", () => {
    for (const value of [undefined, null, 0, true, {}, ["rings"]]) {
      expect(isEnumValue(Category, value)).toBe(false);
    }
  });

  it("checks the enum's values, not its keys", () => {
    const Example = { RED: "red" } as const;
    expect(isEnumValue(Example, "red")).toBe(true);
    expect(isEnumValue(Example, "RED")).toBe(false);
  });
});
