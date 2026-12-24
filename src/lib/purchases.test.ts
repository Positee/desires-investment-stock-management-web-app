import { describe, expect, it } from "vitest";
import { calculatePurchaseTotals, formatPurchaseReference } from "./purchases";

describe("calculatePurchaseTotals", () => {
  const lines = [
    { quantity: 230, unitPriceKobo: 1_500_000 },
    { quantity: 80, unitPriceKobo: 1_400_050 },
    { quantity: 90, unitPriceKobo: 0 },
  ];

  it("adds up each price times its quantity, then transport for every item", () => {
    expect(calculatePurchaseTotals({ transportRateKobo: 30_000, lines })).toEqual({
      productsKobo: 457_004_000,
      transportKobo: 12_000_000,
      totalKobo: 469_004_000,
    });
  });

  it("leaves the products total alone when there is no transport", () => {
    expect(calculatePurchaseTotals({ transportRateKobo: 0, lines }).totalKobo).toBe(457_004_000);
  });
});

describe("formatPurchaseReference", () => {
  it("pads the purchase id", () => {
    expect(formatPurchaseReference(7)).toBe("PUR-000007");
  });
});
