import { describe, expect, it } from "vitest";
import { formatPurchaseReference } from "./purchases";

describe("formatPurchaseReference", () => {
  it("pads the purchase id", () => {
    expect(formatPurchaseReference(7)).toBe("PUR-000007");
  });
});
