import type { Metadata } from "next";
import { Fragment } from "react";
import Form from "next/form";
import Link from "next/link";
import { ChevronRight, Filter, ScrollText, SearchX } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { SelectField } from "@/components/ui/select-field";
import {
  cellClasses,
  headerCellClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import {
  AUDIT_ENTITY_LABELS,
  AUDIT_ENTITY_TYPES,
  collectAuditReferences,
  describeAuditEntry,
  parseAuditEntry,
} from "@/lib/audit-entries";
import { businessToday, formatIsoDate, parseIsoDate, toBusinessDate } from "@/lib/dates";
import { requireSuperAdmin } from "@/lib/session";
import { AuditExportButtons } from "./audit-export-buttons";
import { AUDIT_PAGE_SIZE, getAuditActors, getAuditExport, getAuditNames, getAuditPage } from "./queries";

export const metadata: Metadata = { title: "Audit log" };

export const instant = false;

const auditTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function AuditLogPage({ searchParams }: PageProps<"/audit">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const actors = await getAuditActors();

  const areaParam = readParam(params.area);
  const entityType = AUDIT_ENTITY_TYPES.find((type) => type === areaParam) ?? null;
  const personParam = readParam(params.person);
  const actorId = actors.some((actor) => actor.id === personParam) ? personParam : null;
  const from = parseIsoDate(readParam(params.from));
  const to = parseIsoDate(readParam(params.to));
  const isRangeReversed = Boolean(from && to && from > to);
  const page = parsePageParam(params.page);
  const isFiltered = Boolean(entityType || actorId || from || to);

  const filters = {
    entityType,
    actorId,
    from: isRangeReversed ? null : from,
    to: isRangeReversed ? null : to,
  };
  const [{ rows, totalEntries }, exportRows] = await Promise.all([
    getAuditPage({ ...filters, page }),
    getAuditExport(filters),
  ]);
  const entries = rows.map((row) => ({ ...row, parsed: parseAuditEntry(row) }));
  const names = await getAuditNames(collectAuditReferences(entries.map((entry) => entry.parsed)));
  const allExportEntries = exportRows.map((row) => ({ ...row, parsed: parseAuditEntry(row) }));
  const exportNames = await getAuditNames(collectAuditReferences(allExportEntries.map((entry) => entry.parsed)));
  const excelRows = allExportEntries.map((entry, index) => {
    const view = describeAuditEntry(entry.parsed, exportNames);
    const isoDate = toBusinessDate(new Date(entry.createdAt));
    const previousDate = index > 0 ? toBusinessDate(new Date(allExportEntries[index - 1].createdAt)) : null;
    const date = isoDate === previousDate ? "" : formatIsoDate(isoDate);
    return {
      Date: date,
      When: auditTimeFormatter.format(new Date(entry.createdAt)),
      Who: entry.actorName,
      Activity: view.activity,
      Record: view.record.label,
      Details: [view.summary, ...view.details.map((detail) => `${detail.label}: ${detail.value}`), ...view.lines].join("\n"),
    };
  });

  const filterQuery = {
    ...(entityType && { area: entityType }),
    ...(actorId && { person: actorId }),
    ...(from && { from }),
    ...(to && { to }),
  };

  return (
    <div className="flex flex-col gap-8" data-audit-print-root>
      <PageHeader
        title="Audit log"
        description="Every change to money, stock, prices and records: who made it and when."
        actions={<AuditExportButtons rows={excelRows} />}
      />

      <Form
        action="/audit"
        data-print-hide
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_11rem_11rem_auto] lg:items-start"
      >
        <SelectField id="audit-area" name="area" label="Area" defaultValue={entityType ?? ""}>
          <option value="">Everything</option>
          {AUDIT_ENTITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {AUDIT_ENTITY_LABELS[type]}
            </option>
          ))}
        </SelectField>
        <SelectField id="audit-person" name="person" label="Person" defaultValue={actorId ?? ""}>
          <option value="">Everyone</option>
          {actors.map((actor) => (
            <option key={actor.id} value={actor.id}>
              {actor.name}
            </option>
          ))}
        </SelectField>
        <TextField
          id="audit-from"
          name="from"
          label="From"
          type="date"
          max={businessToday()}
          defaultValue={from ?? ""}
          error={isRangeReversed ? "This is after the To date." : undefined}
        />
        <TextField
          id="audit-to"
          name="to"
          label="To"
          type="date"
          max={businessToday()}
          defaultValue={to ?? ""}
        />
        <Button type="submit" variant="secondary" className="h-14">
          <Filter className="size-5" aria-hidden />
          Filter
        </Button>
      </Form>

      {entries.length === 0 && totalEntries > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No entries on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/audit" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : entries.length === 0 && isFiltered ? (
        <EmptyState
          icon={SearchX}
          title="Nothing matches these filters"
          description="Try a wider date range, or another area or person."
          action={<ButtonLink href="/audit" variant="secondary">Clear filters</ButtonLink>}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="Nothing recorded yet"
          description="Sales, purchases and changes to records will show up here."
        />
      ) : (
        <div className={tableWrapperClasses} data-audit-print-current>
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>When</th>
                <th scope="col" className={headerCellClasses}>Who</th>
                <th scope="col" className={headerCellClasses}>Activity</th>
                <th scope="col" className={headerCellClasses}>Record</th>
                <th scope="col" className={headerCellClasses}>Details</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {entries.map((entry, index) => {
                const view = describeAuditEntry(entry.parsed, names);
                const hasMore = view.details.length > 0 || view.lines.length > 0;
                const isoDate = toBusinessDate(new Date(entry.createdAt));
                const previousDate = index > 0 ? toBusinessDate(new Date(entries[index - 1].createdAt)) : null;
                const dateLabel = isoDate === businessToday() ? "Today" : formatIsoDate(isoDate);

                return (
                  <Fragment key={entry.id}>
                    {isoDate !== previousDate && <tr className="bg-brand-espresso/[0.04]"><th colSpan={5} scope="rowgroup" className={`${cellClasses} text-left font-heading text-sm font-semibold text-brand-espresso`}>{dateLabel}</th></tr>}
                    <tr className="align-top">
                    <td className={`${cellClasses} whitespace-nowrap text-brand-brown tabular-nums`}>
                      {auditTimeFormatter.format(new Date(entry.createdAt))}
                    </td>
                    <td className={`${cellClasses} whitespace-nowrap`}>{entry.actorName}</td>
                    <td className={`${cellClasses} whitespace-nowrap font-medium`}>{view.activity}</td>
                    <td className={`${cellClasses} min-w-40`}>
                      {view.record.href ? (
                        <Link
                          href={view.record.href}
                          className="rounded-md font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                        >
                          {view.record.label}
                        </Link>
                      ) : (
                        <span className="font-medium">{view.record.label}</span>
                      )}
                    </td>
                    <td className={`${cellClasses} w-full`}>
                      {hasMore ? (
                        <details className="group">
                          <summary className="flex cursor-pointer list-none items-start gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange [&::-webkit-details-marker]:hidden">
                            <ChevronRight
                              className="mt-0.5 size-4 shrink-0 text-brand-orange transition-transform group-open:rotate-90 motion-reduce:transition-none"
                              aria-hidden
                            />
                            <span>{view.summary}</span>
                          </summary>
                          <div className="mt-3 ml-6 flex flex-col gap-3 rounded-2xl bg-surface-cream p-4">
                            {view.details.length > 0 && (
                              <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
                                {view.details.map((detail) => (
                                  <div key={detail.label} className="contents">
                                    <dt className="text-brand-brown">{detail.label}</dt>
                                    <dd className="break-words whitespace-pre-line">{detail.value}</dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                            {view.lines.length > 0 && (
                              <ul className="flex flex-col gap-1 border-t border-brand-espresso/10 pt-3">
                                {view.lines.map((line) => (
                                  <li key={line}>{line}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </details>
                      ) : (
                        <span className="ml-6 block">{view.summary}</span>
                      )}
                    </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="hidden" data-audit-print-all>
        <div className={tableWrapperClasses}>
          <table className="w-full text-left text-sm">
            <thead className={tableHeadClasses}><tr>
              {["When", "Who", "Activity", "Record", "Details"].map((label) => <th key={label} scope="col" className={headerCellClasses}>{label}</th>)}
            </tr></thead>
            <tbody className={tableBodyClasses}>{excelRows.map((row, index) => (
              <tr key={`${row.When}-${index}`}>
                <td className={`${cellClasses} whitespace-nowrap`}>{row.When}</td>
                <td className={cellClasses}>{row.Who}</td>
                <td className={cellClasses}>{row.Activity}</td>
                <td className={cellClasses}>{row.Record}</td>
                <td className={`${cellClasses} whitespace-pre-line`}>{row.Details}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      <div data-print-hide>
        <PaginationNav
          label="Audit log pages"
          basePath="/audit"
          page={page}
          pageCount={Math.ceil(totalEntries / AUDIT_PAGE_SIZE)}
          query={filterQuery}
        />
      </div>
    </div>
  );
}
