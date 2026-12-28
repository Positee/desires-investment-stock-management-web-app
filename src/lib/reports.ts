import { businessToday, parseIsoDate, startOfQuarter, startOfWeek } from "./dates";

export const REPORT_KINDS = ["sales", "purchases", "stock", "profitability", "expenses", "staff"] as const;

export type ReportKind = (typeof REPORT_KINDS)[number];

export type ReportRange = { from: string; to: string };

type RangeParam = string | string[] | null | undefined;

function readDate(value: RangeParam) {
  return typeof value === "string" ? parseIsoDate(value) : null;
}

export function readReportRange(from: RangeParam, to: RangeParam, today = businessToday()): ReportRange {
  const end = readDate(to) ?? today;
  const start = readDate(from) ?? `${end.slice(0, 7)}-01`;
  return start <= end ? { from: start, to: end } : { from: end, to: start };
}

export function listQuickRanges(today = businessToday()) {
  return [
    { label: "Daily", from: today, to: today },
    { label: "Weekly", from: startOfWeek(today), to: today },
    { label: "Monthly", from: `${today.slice(0, 7)}-01`, to: today },
    { label: "Quarterly", from: startOfQuarter(today), to: today },
    { label: "Yearly", from: `${today.slice(0, 4)}-01-01`, to: today },
  ];
}

type ProfitLine = { quantity: number; salesKobo: number; costKobo: number };

export function summariseProfit(lines: ProfitLine[], discountKobo: number) {
  const totals = { quantity: 0, salesKobo: 0, costKobo: 0 };
  for (const line of lines) {
    totals.quantity += line.quantity;
    totals.salesKobo += line.salesKobo;
    totals.costKobo += line.costKobo;
  }
  return { ...totals, discountKobo, profitKobo: totals.salesKobo - discountKobo - totals.costKobo };
}

export function formatMargin(profitKobo: number, salesKobo: number) {
  return salesKobo > 0 ? `${((profitKobo / salesKobo) * 100).toFixed(1)}%` : "—";
}
