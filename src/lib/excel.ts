import ExcelJS from "exceljs";
import { koboToNaira } from "./money";
import type { ExportSheet } from "./exports";

const MONEY_FORMAT = "#,##0.00";

export async function buildWorkbook({ name, columns, rows }: ExportSheet) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = columns.map(({ header, width, isMoney }) => ({
    header,
    width,
    style: isMoney ? { numFmt: MONEY_FORMAT } : {},
  }));
  sheet.getRow(1).font = { bold: true };
  for (const row of rows) {
    sheet.addRow(
      row.map((value, index) => (columns[index].isMoney && typeof value === "number" ? koboToNaira(value) : value)),
    );
  }
  return workbook.xlsx.writeBuffer();
}
