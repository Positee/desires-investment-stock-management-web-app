import { describe, expect, it } from "vitest";
import { normalizePhone, projectedCreditUse } from "./customers";

describe("normalizePhone", () => {
  it("keeps the digits of local and international numbers", () => {
    expect(normalizePhone("0803 123 4567")).toBe("08031234567");
    expect(normalizePhone("+234 (803) 123-4567")).toBe("+2348031234567");
  });

  it("rejects text that is not a phone number", () => {
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("call me")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
  });
});

describe("projectedCreditUse", () => {
  it("has nothing to check when there is no limit", () => {
    expect(projectedCreditUse(100, 500, null)).toBeNull();
  });

  it("adds the new debt to what is already owed", () => {
    expect(projectedCreditUse(40_000, 10_000, 50_000)).toEqual({ owedAfterSale: 50_000, creditLimitKobo: 50_000, isOverLimit: false });
    expect(projectedCreditUse(40_000, 10_001, 50_000)).toEqual({ owedAfterSale: 50_001, creditLimitKobo: 50_000, isOverLimit: true });
  });

  it("doesn't warn about a sale paid in full, even for a customer already over the limit", () => {
    expect(projectedCreditUse(60_000, 0, 50_000)).toEqual({ owedAfterSale: 60_000, creditLimitKobo: 50_000, isOverLimit: false });
  });

  it("ignores a negative amount due while the amount paid is being typed", () => {
    expect(projectedCreditUse(40_000, -5_000, 50_000)).toEqual({ owedAfterSale: 40_000, creditLimitKobo: 50_000, isOverLimit: false });
  });
});
