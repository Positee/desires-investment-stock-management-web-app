import { describe, expect, it } from "vitest";
import { businessDayEnd, businessDayStart, parseIsoDate } from "./dates";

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
