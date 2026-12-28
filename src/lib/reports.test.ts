import { describe, expect, it } from "vitest";
import { formatMargin, listQuickRanges, readReportRange, summariseProfit } from "./reports";

describe("readReportRange", () => {
  const today = "2026-12-23";

  it("covers the current month when no dates are given", () => {
    expect(readReportRange(undefined, undefined, today)).toEqual({ from: "2026-12-01", to: today });
  });

  it("starts at the beginning of the chosen end month when only an end date is given", () => {
    expect(readReportRange("", "2026-10-15", today)).toEqual({ from: "2026-10-01", to: "2026-10-15" });
  });

  it("ignores dates that don't exist", () => {
    expect(readReportRange("2026-02-31", "nonsense", today)).toEqual({ from: "2026-12-01", to: today });
  });

  it("puts a reversed range the right way round", () => {
    expect(readReportRange("2026-12-20", "2026-12-05", today)).toEqual({ from: "2026-12-05", to: "2026-12-20" });
  });
});

describe("listQuickRanges", () => {
  it("runs from the start of the day, week, month, quarter and year to today", () => {
    expect(listQuickRanges("2026-12-24")).toEqual([
      { label: "Daily", from: "2026-12-24", to: "2026-12-24" },
      { label: "Weekly", from: "2026-12-21", to: "2026-12-24" },
      { label: "Monthly", from: "2026-12-01", to: "2026-12-24" },
      { label: "Quarterly", from: "2026-10-01", to: "2026-12-24" },
      { label: "Yearly", from: "2026-01-01", to: "2026-12-24" },
    ]);
  });
});

describe("summariseProfit", () => {
  it("takes sale discounts off the profit", () => {
    const lines = [
      { quantity: 3, salesKobo: 3_750_000, costKobo: 3_000_000 },
      { quantity: 1, salesKobo: 250_000, costKobo: 200_000 },
    ];
    expect(summariseProfit(lines, 375_000)).toEqual({
      quantity: 4,
      salesKobo: 4_000_000,
      costKobo: 3_200_000,
      discountKobo: 375_000,
      profitKobo: 425_000,
    });
  });

  it("reports a loss when discounts and cost are more than sales", () => {
    expect(summariseProfit([{ quantity: 1, salesKobo: 100, costKobo: 90 }], 20).profitKobo).toBe(-10);
  });
});

describe("formatMargin", () => {
  it("shows profit as a share of sales", () => {
    expect(formatMargin(250, 1000)).toBe("25.0%");
    expect(formatMargin(-100, 1000)).toBe("-10.0%");
    expect(formatMargin(0, 0)).toBe("—");
  });
});
