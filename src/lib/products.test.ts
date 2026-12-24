import { describe, expect, it } from "vitest";
import { formatProductCode, parseProductCode, summariseStock } from "./products";

describe("product codes", () => {
  it("pads the product id to four digits", () => {
    expect(formatProductCode(7)).toBe("PRD-0007");
    expect(formatProductCode(12345)).toBe("PRD-12345");
  });

  it("reads codes typed in different ways", () => {
    expect(parseProductCode("PRD-0007")).toBe(7);
    expect(parseProductCode("prd7")).toBe(7);
    expect(parseProductCode("  Prd-0012 ")).toBe(12);
  });

  it("ignores text that is not a code", () => {
    expect(parseProductCode("Layer feed")).toBeNull();
    expect(parseProductCode("PRD-")).toBeNull();
    expect(parseProductCode("PRD-1234567890")).toBeNull();
  });
});

describe("stock totals", () => {
  it("adds the money and keeps each package type apart", () => {
    expect(
      summariseStock([
        { packageType: "bag", productCount: 2, quantity: 591, costKobo: 500_000, sellingKobo: 650_000 },
        { packageType: "bottle", productCount: 1, quantity: 12, costKobo: 30_000, sellingKobo: 42_000 },
      ]),
    ).toEqual({
      totalProducts: 3,
      costKobo: 530_000,
      sellingKobo: 692_000,
      quantities: [
        { packageType: "bag", quantity: 591 },
        { packageType: "bottle", quantity: 12 },
      ],
    });
  });

  it("returns zeros when no product matches", () => {
    expect(summariseStock([])).toEqual({ totalProducts: 0, costKobo: 0, sellingKobo: 0, quantities: [] });
  });
});
