import { describe, expect, it } from "vitest";
import { businessDayEnd, businessDayStart, formatBusinessTime, formatLongDate, formatNumericDate, parseIsoDate, startOfWeek } from "./dates";

describe("business days", () => {
  it("starts and ends a day at midnight in Lagos", () => {
    expect(businessDayStart("2026-12-02").toISOString()).toBe("2026-12-01T23:00:00.000Z");
    expect(businessDayEnd("2026-12-02").toISOString()).toBe("2026-12-02T23:00:00.000Z");
  });

  it("accepts only real calendar dates", () => {
    expect(parseIsoDate("2026-12-02")).toBe("2026-12-02");
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseIsoDate("2/12/2026")).toBeNull();
    expect(parseIsoDate("")).toBeNull();
  });
});

describe("startOfWeek", () => {
  it("goes back to Monday, across months and years", () => {
    expect(startOfWeek("2026-12-24")).toBe("2026-12-21");
    expect(startOfWeek("2026-12-21")).toBe("2026-12-21");
    expect(startOfWeek("2026-12-27")).toBe("2026-12-21");
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28");
  });
});

describe("printed dates", () => {
  it("shows the time in Lagos", () => {
    expect(formatBusinessTime(new Date("2026-12-24T13:05:00Z"))).toMatch(/^2:05\s?pm$/i);
  });

  it("writes the month in full or as numbers", () => {
    expect(formatLongDate("2026-12-14")).toBe("14 December 2026");
    expect(formatNumericDate("2026-11-28")).toBe("28/11/2026");
  });
});
