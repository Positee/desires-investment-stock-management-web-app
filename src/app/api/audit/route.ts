import type { NextRequest } from "next/server";
import { readAuditFilters } from "@/app/(app)/audit/filters";
import { getAuditActors, getAuditExport, getAuditNames } from "@/app/(app)/audit/queries";
import { collectAuditReferences, describeAuditEntry, parseAuditEntry } from "@/lib/audit-entries";
import { businessToday, formatBusinessDateTime } from "@/lib/dates";
import { excelResponse } from "@/lib/excel";
import { requireSuperAdmin } from "@/lib/session";

export async function GET(request: NextRequest) {
  await requireSuperAdmin();
  const filters = readAuditFilters(Object.fromEntries(request.nextUrl.searchParams), await getAuditActors());
  const entries = (await getAuditExport(filters)).map((row) => ({ ...row, parsed: parseAuditEntry(row) }));
  const names = await getAuditNames(collectAuditReferences(entries.map((entry) => entry.parsed)));

  return excelResponse(`audit-log-${businessToday()}`, {
    name: "Audit log",
    columns: [
      { header: "When", width: 26 },
      { header: "Who", width: 24 },
      { header: "Activity", width: 24 },
      { header: "Record", width: 32 },
      { header: "Summary", width: 60 },
      { header: "Details", width: 80 },
    ],
    rows: entries.map((entry) => {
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
  });
}
