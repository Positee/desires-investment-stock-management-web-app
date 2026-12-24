import type { NextRequest } from "next/server";
import { readAuditFilters } from "@/app/(app)/audit/filters";
import { AUDIT_EXPORT_LIMIT, getAuditActors, getAuditExport, getAuditNames } from "@/app/(app)/audit/queries";
import { collectAuditReferences, describeAuditEntry, parseAuditEntry } from "@/lib/audit-entries";
import { businessToday, formatBusinessDateTime } from "@/lib/dates";
import { exportResponse } from "@/lib/export-response";
import { readExportFormat } from "@/lib/exports";
import { requireSuperAdmin } from "@/lib/session";

const TRUNCATED_NOTICE = `Only the latest ${AUDIT_EXPORT_LIMIT.toLocaleString("en-NG")} entries are included. Filter by date to export older ones.`;

export async function GET(request: NextRequest) {
  await requireSuperAdmin();
  const filters = readAuditFilters(Object.fromEntries(request.nextUrl.searchParams), await getAuditActors());
  const { rows, isTruncated } = await getAuditExport(filters);
  const entries = rows.map((row) => ({ ...row, parsed: parseAuditEntry(row) }));
  const names = await getAuditNames(collectAuditReferences(entries.map((entry) => entry.parsed)));

  return exportResponse(`audit-log-${businessToday()}`, readExportFormat(request.nextUrl.searchParams.get("format")), {
    name: "Audit log",
    columns: [
      { header: "When", width: 26 },
      { header: "Who", width: 24 },
      { header: "Activity", width: 24 },
      { header: "Record", width: 32 },
      { header: "Summary", width: 60 },
      { header: "Details", width: 80 },
    ],
    rows: [
      ...(isTruncated ? [[TRUNCATED_NOTICE]] : []),
      ...entries.map((entry) => {
        const view = describeAuditEntry(entry.parsed, names);
        return [
          formatBusinessDateTime(entry.createdAt),
          entry.actorName,
          view.activity,
          view.record.label,
          view.summary,
          [...view.details.map((detail) => `${detail.label}: ${detail.value}`), ...view.lines].join("\n"),
        ];
      }),
    ],
  });
}
