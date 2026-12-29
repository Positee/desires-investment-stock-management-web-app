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

export function readStaffDepartment(value: string | string[] | null | undefined) {
  return STAFF_DEPARTMENTS.find((department) => department === value) ?? null;
}

export function formatStaffDepartment(department: StaffDepartment | null) {
  return department ? STAFF_DEPARTMENT_LABELS[department] : "Not set";
}

export function formatStaffCode(staffId: number) {
  return `STF-${String(staffId).padStart(4, "0")}`;
}
