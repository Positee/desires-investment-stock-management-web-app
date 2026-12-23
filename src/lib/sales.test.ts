import { describe, expect, it } from "vitest";
import { calculateSaleTotals, formatReceiptNumber, formatSaleNumber } from "./sales";

describe("calculateSaleTotals", () => {
  it("adds line totals and applies no discount", () => {
    expect(
      calculateSaleTotals({
        lines: [
          { unitPriceKobo: 1_250_000, quantity: 5 },
          { unitPriceKobo: 1_400_000, quantity: 2 },
        ],
        discountBasisPoints: 0,
        amountPaidKobo: 9_050_000,
      }),
    ).toEqual({
      subtotalKobo: 9_050_000,
      discountKobo: 0,
      totalKobo: 9_050_000,
      amountDueKobo: 0,
    });
  });

  it("applies a percentage discount and leaves the unpaid part as due", () => {
    expect(
      calculateSaleTotals({
        lines: [{ unitPriceKobo: 1_000_000, quantity: 3 }],
        discountBasisPoints: 250,
        amountPaidKobo: 2_000_000,
      }),
    ).toEqual({
      subtotalKobo: 3_000_000,
      discountKobo: 75_000,
      totalKobo: 2_925_000,
      amountDueKobo: 925_000,
    });
  });

  it("rounds a half-kobo discount up", () => {
    const { discountKobo } = calculateSaleTotals({
      lines: [{ unitPriceKobo: 1, quantity: 50 }],
      discountBasisPoints: 100,
      amountPaidKobo: 0,
    });
    expect(discountKobo).toBe(1);
  });

  it("keeps large totals exact", () => {
    const { discountKobo, totalKobo } = calculateSaleTotals({
      lines: [{ unitPriceKobo: 999_999_999_999, quantity: 1 }],
      discountBasisPoints: 3_333,
      amountPaidKobo: 0,
    });
    expect(discountKobo).toBe(333_300_000_000);
    expect(totalKobo).toBe(666_699_999_999);
  });
});

describe("formatSaleNumber", () => {
  it("pads the sale id", () => {
    expect(formatSaleNumber(42)).toBe("SAL-000042");
  });
});

describe("formatReceiptNumber", () => {
  it("joins the sale date and the sale's place in that day", () => {
    expect(formatReceiptNumber("2026-12-24", 3)).toBe("DR2612243");
  });
});
