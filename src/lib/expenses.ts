export const EXPENSE_TYPES = [
  "fuel",
  "carriage",
  "repairs",
  "asset",
  "service",
  "dues",
  "security_fees",
  "pr",
  "gifts",
  "salary",
  "loan",
  "other",
] as const;

export type ExpenseType = (typeof EXPENSE_TYPES)[number];

export const EXPENSE_TYPE_LABELS: Record<ExpenseType, string> = {
  fuel: "Fuel",
  carriage: "Carriage",
  repairs: "Repairs",
  asset: "Asset",
  service: "Service",
  dues: "Dues",
  security_fees: "Security fees",
  pr: "PR",
  gifts: "Gifts",
  salary: "Salary",
  loan: "Loan",
  other: "Other",
};

export const EXPENSE_RECIPIENT_MAX_LENGTH = 120;
export const EXPENSE_DESCRIPTION_MAX_LENGTH = 500;
export const MAX_EXPENSE_QUANTITY = 1_000_000;

const QUANTITY_PATTERN = /^\d+(\.\d{1,3})?$/;

export function expenseTypeLabel(type: string) {
  return EXPENSE_TYPE_LABELS[type as ExpenseType] ?? type;
}

export function formatExpenseReference(expenseId: number) {
  return `EXP-${String(expenseId).padStart(4, "0")}`;
}

export function parseExpenseQuantity(input: string): number | null {
  const text = input.replaceAll(",", "").trim();
  if (!QUANTITY_PATTERN.test(text)) return null;
  const quantity = Number(text);
  return quantity > 0 && quantity <= MAX_EXPENSE_QUANTITY ? quantity : null;
}

export function formatExpenseQuantity(quantity: number) {
  return quantity.toLocaleString("en-NG", { maximumFractionDigits: 3 });
}

/** Total in kobo for a quantity at a rate in kobo, rounded to the nearest kobo. */
export function expenseTotalKobo(quantity: number, rateKobo: number) {
  return Math.round(quantity * rateKobo);
}
