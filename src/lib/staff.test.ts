import { describe, expect, it } from "vitest";
import { formatMonth, formatStaffCode, parseMonth, staffDepartmentLabel } from "./staff";

describe("staff helpers", () => {
  it("formats department labels", () => {
    expect(staffDepartmentLabel("sales")).toBe("Sales");
    expect(staffDepartmentLabel("poultry")).toBe("Poultry");
    expect(staffDepartmentLabel("crops")).toBe("Crops");
    expect(staffDepartmentLabel("accounts")).toBe("Accounts");
    expect(staffDepartmentLabel(null)).toBe("—");
    expect(staffDepartmentLabel(undefined)).toBe("—");
    expect(staffDepartmentLabel("logistics")).toBe("logistics");
  });

  it("formats staff codes", () => {
    expect(formatStaffCode(4)).toBe("STF-0004");
    expect(formatStaffCode(12345)).toBe("STF-12345");
  });

  it("parses and formats month values", () => {
    expect(parseMonth("2026-12", "2026-01")).toBe("2026-12");
    expect(parseMonth("2026-13", "2026-01")).toBe("2026-01");
    expect(parseMonth("invalid", "2026-01")).toBe("2026-01");
    expect(formatMonth("2026-12")).toBe("December 2026");
  });
});
