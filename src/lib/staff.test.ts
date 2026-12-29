import { describe, expect, it } from "vitest";
import { staffInput } from "@/app/(app)/staff/staff-input";
import { readStaffDepartment } from "./staff";

const record = {
  name: "Ade Bello",
  phone: "0803 123 4567",
  address: "Ikorodu",
  dateOfBirth: "",
  department: "poultry",
  salary: "150,000",
  loan: "50,000.50",
};

describe("staff records", () => {
  it("reads the department and the loan in kobo", () => {
    expect(staffInput.parse(record)).toMatchObject({ department: "poultry", salary: 15_000_000, loan: 5_000_050 });
  });

  it("lets both be left empty", () => {
    expect(staffInput.parse({ ...record, department: "", loan: " " })).toMatchObject({ department: null, loan: 0 });
  });

  it("refuses an unknown department or a loan that isn't an amount", () => {
    const { error } = staffInput.safeParse({ ...record, department: "legal", loan: "-5" });
    expect(error?.issues.map(({ path }) => path[0])).toEqual(["department", "loan"]);
  });

  it("ignores an unknown department in a report link", () => {
    expect(readStaffDepartment("crops")).toBe("crops");
    expect(readStaffDepartment("legal")).toBeNull();
    expect(readStaffDepartment(undefined)).toBeNull();
  });
});
