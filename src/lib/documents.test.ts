import { describe, expect, it } from "vitest";
import { calculateOrderDocumentTotal, calculateTransportTotal, formatDocumentNaira, formatFeedOrderNumber } from "./documents";

describe("feed order document values", () => {
  it("uses the order date in the reference number", () => {
    expect(formatFeedOrderNumber("2026-12-14")).toBe("DN141226");
  });

  it("calculates transport per bag and includes it in the document total", () => {
    const transport = calculateTransportTotal("300", 400);
    expect(transport).toBe(12_000_000);
    expect(calculateOrderDocumentTotal(669_810_000, transport ?? 0)).toBe(681_810_000);
  });

  it("rejects an invalid transport rate", () => {
    expect(calculateTransportTotal("three hundred", 400)).toBeNull();
  });

  it("formats list and extended prices without a currency symbol", () => {
    expect(formatDocumentNaira(1_679_000)).toBe("16,790");
    expect(formatDocumentNaira(386_170_000, 2)).toBe("3,861,700.00");
  });
});
