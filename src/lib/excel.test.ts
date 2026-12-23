import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { buildWorkbook } from "./excel";

describe("buildWorkbook", () => {
  it("writes money as naira numbers and keeps text that looks like a formula as text", async () => {
    const file = await buildWorkbook({
      name: "Sales",
      columns: [
        { header: "Customer", width: 30 },
        { header: "Total (NGN)", width: 18, isMoney: true },
      ],
      rows: [["=1+1", 3_375_050]],
    });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file);
    const sheet = workbook.getWorksheet("Sales")!;

    expect(sheet.getCell("A1").value).toBe("Customer");
    expect(sheet.getCell("A2").value).toBe("=1+1");
    expect(sheet.getCell("B2").value).toBe(33_750.5);
    expect(sheet.getCell("B2").numFmt).toBe("#,##0.00");
  });
});
