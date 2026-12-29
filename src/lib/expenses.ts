export const EXPENSE_TYPES = [
  "farm_supplies",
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
  farm_supplies: "Farm supplies",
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
export const EXPENSE_QUANTITY_DECIMALS = 3;
export const MAX_EXPENSE_LINES = 50;
export const NOT_STAFF = "not_staff";

const STAFF_PAY_TYPES: readonly ExpenseType[] = ["salary", "loan"];
const QUANTITY_PATTERN = /^\d+(\.\d{1,3})?$/;
const QUANTITY_UNITS = 10 ** EXPENSE_QUANTITY_DECIMALS;

export function listExpenseTypes(canSeeStaffPay: boolean) {
  return canSeeStaffPay ? EXPENSE_TYPES : EXPENSE_TYPES.filter((type) => !STAFF_PAY_TYPES.includes(type));
}

export function parseExpenseQuantity(input: string) {
  const text = input.replaceAll(",", "").trim();
  if (!QUANTITY_PATTERN.test(text)) return null;
  const quantity = Number(text);
  return quantity > 0 && quantity <= MAX_EXPENSE_QUANTITY ? quantity : null;
}

export function calculateExpenseTotal(quantity: number, rateKobo: number) {
  const quantityUnits = BigInt(Math.round(quantity * QUANTITY_UNITS));
  return Number((quantityUnits * BigInt(rateKobo) + BigInt(QUANTITY_UNITS / 2)) / BigInt(QUANTITY_UNITS));
}

export function formatExpenseQuantity(quantity: number) {
  return quantity.toLocaleString("en-NG", { maximumFractionDigits: EXPENSE_QUANTITY_DECIMALS });
}

export function describeExpense({ recipient, description }: { recipient: string | null; description: string | null }) {
  return [description, recipient].filter(Boolean).join(" · ");
}

export function formatExpenseReference(expenseId: number) {
  return `EXP-${String(expenseId).padStart(6, "0")}`;
}
