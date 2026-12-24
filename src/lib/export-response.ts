import { buildCsv } from "./csv";
import { buildWorkbook } from "./excel";
import type { ExportFormat, ExportSheet } from "./exports";

const CONTENT_TYPES: Record<ExportFormat, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
};

export async function exportResponse(fileName: string, format: ExportFormat, sheet: ExportSheet) {
  return new Response(format === "csv" ? buildCsv(sheet) : await buildWorkbook(sheet), {
    headers: {
      "Content-Type": CONTENT_TYPES[format],
      "Content-Disposition": `attachment; filename="${fileName}.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
