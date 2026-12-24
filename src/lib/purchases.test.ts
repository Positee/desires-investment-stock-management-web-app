import { describe, expect, it } from "vitest";
import { calculatePurchaseTotals, formatPurchaseReference, sumCostPrices } from "./purchases";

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

describe("sumCostPrices", () => {
  it("multiplies each cost price by its quantity", () => {
    expect(
      sumCostPrices([
        { quantity: 10, purchasePriceKobo: 1_500_000 },
        { quantity: 3, purchasePriceKobo: 250_050 },
      ]),
    ).toBe(15_750_150);
  });

  it("gives no total when a cost price is hidden or a quantity is not valid", () => {
    expect(sumCostPrices([{ quantity: 10, purchasePriceKobo: undefined }])).toBeNull();
    expect(
      sumCostPrices([
        { quantity: 10, purchasePriceKobo: 100 },
        { quantity: Number.NaN, purchasePriceKobo: 100 },
      ]),
    ).toBeNull();
    expect(sumCostPrices([{ quantity: 1.5, purchasePriceKobo: 100 }])).toBeNull();
  });

  it("gives no total when nothing is chosen or every cost price is zero", () => {
    expect(sumCostPrices([])).toBeNull();
    expect(sumCostPrices([{ quantity: 4, purchasePriceKobo: 0 }])).toBeNull();
  });
});

describe("formatPurchaseReference", () => {
  it("pads the purchase id", () => {
    expect(formatPurchaseReference(7)).toBe("PUR-000007");
  });
});
