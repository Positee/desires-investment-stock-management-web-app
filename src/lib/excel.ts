import ExcelJS from "exceljs";
import { koboToNaira } from "./money";

const EXCEL_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MONEY_FORMAT = "#,##0.00";

export type ExcelColumn = { header: string; width: number; isMoney?: boolean };

type ExcelSheet = {
  name: string;
  columns: ExcelColumn[];
  rows: (string | number | null)[][];
};

export async function buildWorkbook({ name, columns, rows }: ExcelSheet) {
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

export async function excelResponse(fileName: string, sheet: ExcelSheet) {
  return new Response(await buildWorkbook(sheet), {
    headers: {
      "Content-Type": EXCEL_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${fileName}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
