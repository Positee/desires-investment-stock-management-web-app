import { describe, expect, it } from "vitest";
import { calculateTransport } from "./transport";

describe("calculateTransport", () => {
  it("charges the rate for every item across all lines", () => {
    expect(calculateTransport(30_000, [{ quantity: 230 }, { quantity: 80 }, { quantity: 90 }])).toBe(12_000_000);
  });

  it("is zero when there is no charge", () => {
    expect(calculateTransport(0, [{ quantity: 5 }])).toBe(0);
  });
});
