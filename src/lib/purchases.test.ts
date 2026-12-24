import { describe, expect, it } from "vitest";
import { calculatePurchaseTotals, formatPurchaseReference } from "./purchases";

describe("calculatePurchaseTotals", () => {
  const lines = [{ quantity: 230 }, { quantity: 80 }, { quantity: 90 }];

  it("adds transport for every item to the products total", () => {
    expect(calculatePurchaseTotals({ productsTotalKobo: 669_810_000, transportRateKobo: 30_000, lines })).toEqual({
      transportKobo: 12_000_000,
      totalKobo: 681_810_000,
    });
  });

  it("leaves the products total alone when there is no transport", () => {
    expect(calculatePurchaseTotals({ productsTotalKobo: 500_000, transportRateKobo: 0, lines }).totalKobo).toBe(500_000);
  });
});

describe("formatPurchaseReference", () => {
  it("pads the purchase id", () => {
    expect(formatPurchaseReference(7)).toBe("PUR-000007");
  });
});
