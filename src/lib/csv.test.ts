import { describe, expect, it } from "vitest";
import { buildCsv } from "./csv";
import { exportUrl, moneyColumn, readExportFormat, textColumn } from "./exports";

describe("buildCsv", () => {
  const columns = [textColumn("Customer"), textColumn("Items"), moneyColumn("Total")];

  it("writes money in naira and starts with the mark Excel needs to read ₦ and accents", () => {
    expect(buildCsv({ name: "Sales", columns, rows: [["Mama Ade", 3, 3_375_050]] })).toBe(
      '\uFEFF"Customer","Items","Total (NGN)"\r\n"Mama Ade",3,33750.50\r\n',
    );
  });

  it("keeps commas, quotes and new lines inside one cell", () => {
    expect(buildCsv({ name: "Sales", columns: [textColumn("Name")], rows: [['Ade, "Feeds"\nLagos']] })).toContain(
      '"Ade, ""Feeds""\nLagos"',
    );
  });

  it("stops text from running as a formula but leaves negative amounts alone", () => {
    const csv = buildCsv({ name: "Sales", columns, rows: [["=1+1", null, -50_000]] });
    expect(csv).toContain(`"'=1+1",,-500.00`);
  });
});

describe("export links", () => {
  it("falls back to Excel for an unknown format", () => {
    expect(readExportFormat("csv")).toBe("csv");
    expect(readExportFormat("exe")).toBe("xlsx");
    expect(readExportFormat(null)).toBe("xlsx");
  });

  it("keeps the filters in the link", () => {
    expect(exportUrl("/api/reports/sales", { from: "2026-12-01" }, "csv")).toBe(
      "/api/reports/sales?from=2026-12-01&format=csv",
    );
  });
});
