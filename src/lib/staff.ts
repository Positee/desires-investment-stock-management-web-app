export const STAFF_NAME_MAX_LENGTH = 120;
export const STAFF_ADDRESS_MAX_LENGTH = 500;
export const STAFF_QUALIFICATION_MAX_LENGTH = 160;

export const STAFF_DEPARTMENTS = ["sales", "poultry", "crops", "accounts"] as const;

export type StaffDepartment = (typeof STAFF_DEPARTMENTS)[number];

export const STAFF_DEPARTMENT_LABELS: Record<StaffDepartment, string> = {
  sales: "Sales",
  poultry: "Poultry",
  crops: "Crops",
  accounts: "Accounts",
};

export function staffDepartmentLabel(department: string | null | undefined) {
  if (!department) return "—";
  return STAFF_DEPARTMENT_LABELS[department as StaffDepartment] ?? department;
}

export function formatStaffCode(staffId: number) {
  return `STF-${String(staffId).padStart(4, "0")}`;
}

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Reads a `YYYY-MM` month value, falling back to the supplied default. */
export function parseMonth(input: string | null | undefined, fallback: string) {
  return input && MONTH_PATTERN.test(input) ? input : fallback;
}

const monthLabelFormatter = new Intl.DateTimeFormat("en-NG", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});

export function formatMonth(month: string) {
  return monthLabelFormatter.format(new Date(`${month}-01T00:00:00Z`));
}
