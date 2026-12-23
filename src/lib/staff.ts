export const STAFF_NAME_MAX_LENGTH = 120;
export const STAFF_ADDRESS_MAX_LENGTH = 500;
export const STAFF_QUALIFICATION_MAX_LENGTH = 160;

export function formatStaffCode(staffId: number) {
  return `STF-${String(staffId).padStart(4, "0")}`;
}
