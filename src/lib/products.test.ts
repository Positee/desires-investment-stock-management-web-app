import { describe, expect, it } from "vitest";
import { formatProductCode, parseProductCode } from "./products";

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
