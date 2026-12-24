export const BALANCE_ENTRY_KINDS = ["payment", "write_off", "credit_cleared"] as const;

export type BalanceEntryKind = (typeof BALANCE_ENTRY_KINDS)[number];

export const BALANCE_ENTRY_LABELS: Record<BalanceEntryKind, string> = {
  payment: "Payment",
  write_off: "Balance written off",
  credit_cleared: "Credit cleared",
};

export const BALANCE_REASON_MAX_LENGTH = 300;

export function splitBalance(totalKobo: number, settledKobo: number) {
  const differenceKobo = totalKobo - settledKobo;
  return { amountDueKobo: Math.max(differenceKobo, 0), creditKobo: Math.max(-differenceKobo, 0) };
}
