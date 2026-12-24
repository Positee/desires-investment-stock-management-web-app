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
        transportRateKobo: 0,
        amountPaidKobo: 9_050_000,
      }),
    ).toEqual({
      subtotalKobo: 9_050_000,
      discountKobo: 0,
      transportKobo: 0,
      totalKobo: 9_050_000,
      amountDueKobo: 0,
      creditKobo: 0,
    });
  });

  it("applies a percentage discount and leaves the unpaid part as due", () => {
    expect(
      calculateSaleTotals({
        lines: [{ unitPriceKobo: 1_000_000, quantity: 3 }],
        discountBasisPoints: 250,
        transportRateKobo: 0,
        amountPaidKobo: 2_000_000,
      }),
    ).toEqual({
      subtotalKobo: 3_000_000,
      discountKobo: 75_000,
      transportKobo: 0,
      totalKobo: 2_925_000,
      amountDueKobo: 925_000,
      creditKobo: 0,
    });
  });

  it("keeps what is paid over the total as credit", () => {
    expect(
      calculateSaleTotals({
        lines: [{ unitPriceKobo: 1_000_000, quantity: 1 }],
        discountBasisPoints: 0,
        transportRateKobo: 0,
        amountPaidKobo: 1_200_000,
      }),
    ).toMatchObject({ amountDueKobo: 0, creditKobo: 200_000 });
  });

  it("rounds a half-kobo discount up", () => {
    const { discountKobo } = calculateSaleTotals({
      lines: [{ unitPriceKobo: 1, quantity: 50 }],
      discountBasisPoints: 100,
      transportRateKobo: 0,
      amountPaidKobo: 0,
    });
    expect(discountKobo).toBe(1);
  });

  it("keeps large totals exact", () => {
    const { discountKobo, totalKobo } = calculateSaleTotals({
      lines: [{ unitPriceKobo: 999_999_999_999, quantity: 1 }],
      discountBasisPoints: 3_333,
      transportRateKobo: 0,
      amountPaidKobo: 0,
    });
    expect(discountKobo).toBe(333_300_000_000);
    expect(totalKobo).toBe(666_699_999_999);
  });
});

describe("transport on a sale", () => {
  it("adds transport after the discount, so the discount never reduces it", () => {
    expect(
      calculateSaleTotals({
        lines: [
          { unitPriceKobo: 1_000_000, quantity: 3 },
          { unitPriceKobo: 500_000, quantity: 2 },
        ],
        discountBasisPoints: 1_000,
        transportRateKobo: 30_000,
        amountPaidKobo: 1_000_000,
      }),
    ).toEqual({
      subtotalKobo: 4_000_000,
      discountKobo: 400_000,
      transportKobo: 150_000,
      totalKobo: 3_750_000,
      amountDueKobo: 2_750_000,
      creditKobo: 0,
    });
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
