export const CUSTOMER_TYPES = ["priority", "regular", "occasional"] as const;

export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  priority: "Priority",
  regular: "Regular",
  occasional: "Occasional",
};

export const DEFAULT_CUSTOMER_TYPE: CustomerType = "regular";

export const CUSTOMER_NAME_MAX_LENGTH = 120;
export const CUSTOMER_ADDRESS_MAX_LENGTH = 200;
export const CUSTOMER_NOTES_MAX_LENGTH = 1000;
export const EMAIL_MAX_LENGTH = 254;

const PHONE_SEPARATORS = /[\s\-().]/g;
const PHONE_PATTERN = /^\+?\d{7,15}$/;

export function normalizePhone(text: string) {
  const phone = text.replace(PHONE_SEPARATORS, "");
  return PHONE_PATTERN.test(phone) ? phone : null;
}

export function projectedCreditUse(outstandingKobo: number, newDebtKobo: number, creditLimitKobo: number | null) {
  if (creditLimitKobo === null) return null;
  const addedDebtKobo = Math.max(newDebtKobo, 0);
  const owedAfterSale = outstandingKobo + addedDebtKobo;
  return { owedAfterSale, creditLimitKobo, isOverLimit: addedDebtKobo > 0 && owedAfterSale > creditLimitKobo };
}
