import { Fragment } from "react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ChevronRight, Filter, ScrollText, SearchX } from "lucide-react";
import { ExportMenu } from "@/components/export-menu";
import { Button, ButtonLink } from "@/components/ui/button";
import { DayHeadingRow } from "@/components/ui/day-heading-row";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import { SelectField } from "@/components/ui/select-field";
import {
  cellClasses,
  headerCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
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
import { businessToday, formatBusinessTime, formatIsoDate, toBusinessDate } from "@/lib/dates";
import { requireSuperAdmin } from "@/lib/session";
import { auditFilterQuery, isReversedRange, readAuditFilters } from "./filters";
import { AUDIT_PAGE_SIZE, getAuditActors, getAuditNames, getAuditPage } from "./queries";

export const metadata: Metadata = { title: "Audit log" };

export const instant = false;

export default async function AuditLogPage({ searchParams }: PageProps<"/audit">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const actors = await getAuditActors();

  const filters = readAuditFilters(params, actors);
  const { entityType, actorId, from, to } = filters;
  const isRangeReversed = isReversedRange(filters);
  const page = parsePageParam(params.page);
  const isFiltered = Boolean(entityType || actorId || from || to);
  const filterQuery = auditFilterQuery(filters);
  const today = businessToday();

  const { rows, totalEntries } = await getAuditPage(filters, page);
  const entries = rows.map((row) => ({ ...row, parsed: parseAuditEntry(row) }));
  const names = await getAuditNames(collectAuditReferences(entries.map((entry) => entry.parsed)));

  const printedFilters = [
    `Area: ${entityType ? AUDIT_ENTITY_LABELS[entityType] : "Everything"}`,
    `Person: ${actors.find((actor) => actor.id === actorId)?.name ?? "Everyone"}`,
    !isRangeReversed && from && `From: ${formatIsoDate(from)}`,
    !isRangeReversed && to && `To: ${formatIsoDate(to)}`,
    `This page shows ${rows.length} of ${totalEntries} entries`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Audit log"
        description="Every change to money, stock, prices and records: who made it and when."
        actions={
          <ExportMenu
            path="/api/audit"
            query={filterQuery}
            formats={["csv"]}
            compactPdf
            printNote={totalEntries > rows.length ? "Covers this page only" : undefined}
          />
        }
      />

      <p className="hidden text-sm print:block">{printedFilters.join(" · ")}</p>

      <Form
        action="/audit"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_11rem_11rem_auto] lg:items-start print:hidden"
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
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-4xl print:min-w-0 print:text-xs`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Time</th>
                <th scope="col" className={headerCellClasses}>Who</th>
                <th scope="col" className={headerCellClasses}>Activity</th>
                <th scope="col" className={headerCellClasses}>Record</th>
                <th scope="col" className={headerCellClasses}>Details</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {entries.map((entry, index) => {
                const day = toBusinessDate(entry.createdAt);
                const isNewDay = index === 0 || toBusinessDate(entries[index - 1].createdAt) !== day;
                const view = describeAuditEntry(entry.parsed, names);
                const hasMore = view.details.length > 0 || view.lines.length > 0;

                return (
                  <Fragment key={entry.id}>
                    {isNewDay && <DayHeadingRow label={day === today ? "Today" : formatIsoDate(day)} columnCount={5} />}
                    <tr className={`${tableRowClasses} align-top`}>
                      <td data-label="Time" className={`${cellClasses} whitespace-nowrap text-brand-brown tabular-nums`}>
                        {formatBusinessTime(entry.createdAt)}
                      </td>
                      <td data-label="Who" className={`${cellClasses} whitespace-nowrap`}>{entry.actorName}</td>
                      <td className={`${primaryCellClasses} whitespace-nowrap font-medium max-md:order-first`}>{view.activity}</td>
                      <td data-label="Record" className={`${cellClasses} min-w-40`}>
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
                      <td className="w-full px-4 py-3 max-md:p-0 max-md:pt-1">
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

      <PaginationNav
        label="Audit log pages"
        basePath="/audit"
        page={page}
        pageCount={Math.ceil(totalEntries / AUDIT_PAGE_SIZE)}
        query={filterQuery}
      />
    </div>
  );
}
