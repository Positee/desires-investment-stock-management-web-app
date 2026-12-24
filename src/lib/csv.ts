import type { ExportSheet } from "./exports";
import { koboToNaira } from "./money";

const FORMULA_START = /^[=+\-@\t\r]/;

function csvCell(value: string | number | null, isMoney = false) {
  if (value === null) return "";
  if (typeof value === "number") return isMoney ? koboToNaira(value).toFixed(2) : String(value);
  const safeText = FORMULA_START.test(value) ? `'${value}` : value;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function buildCsv({ columns, rows }: ExportSheet) {
  const lines = [
    columns.map((column) => csvCell(column.header)),
    ...rows.map((row) => row.map((value, index) => csvCell(value, columns[index].isMoney))),
  ];
  return `\uFEFF${lines.map((line) => line.join(",")).join("\r\n")}\r\n`;
}
