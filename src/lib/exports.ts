export const EXPORT_FORMATS = ["xlsx", "csv"] as const;

export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export type ExportColumn = { header: string; width: number; isMoney?: boolean };

export type ExportSheet = {
  name: string;
  columns: ExportColumn[];
  rows: (string | number | null)[][];
};

export const textColumn = (header: string, width = 16): ExportColumn => ({ header, width });
export const moneyColumn = (header: string): ExportColumn => ({ header: `${header} (NGN)`, width: 24, isMoney: true });

export function readExportFormat(value: string | null): ExportFormat {
  return EXPORT_FORMATS.find((format) => format === value) ?? "xlsx";
}

export function exportUrl(path: string, query: Record<string, string>, format: ExportFormat) {
  return `${path}?${new URLSearchParams({ ...query, format })}`;
}
