import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChartColumn } from "lucide-react";
import { ExportMenu } from "@/components/export-menu";
import { DateRangeForm } from "@/components/date-range-form";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { denseTableClasses, tableClasses, tableWrapperClasses } from "@/components/ui/table-styles";
import { businessToday, formatIsoDate } from "@/lib/dates";
import { listQuickRanges, type ReportKind, type ReportRange } from "@/lib/reports";
import { getCompanyDetails } from "../settings/company/queries";

type ReportPageProps = {
  kind: ReportKind;
  title: string;
  description: string;
  range?: ReportRange;
  periodLabel?: string;
  exportQuery?: Record<string, string>;
  filterControls?: ReactNode;
  stats: { label: string; value: string }[];
  isEmpty: boolean;
  children: ReactNode;
};

export async function ReportPage({
  kind,
  title,
  description,
  range,
  periodLabel,
  exportQuery,
  filterControls,
  stats,
  isEmpty,
  children,
}: ReportPageProps) {
  const { companyName } = await getCompanyDetails();
  const period =
    periodLabel ??
    (range
      ? `${formatIsoDate(range.from)} to ${formatIsoDate(range.to)}`
      : `As of ${formatIsoDate(businessToday())}`);
  const quickRanges = range ? listQuickRanges() : [];
  const currentRange = range
    ? quickRanges.find(({ from, to }) => from === range.from && to === range.to)
    : undefined;
  const path = `/reports/${kind}`;

  return (
    <div className="flex flex-col gap-8">
      <div className="hidden items-center gap-4 border-b border-brand-black/20 pb-3 print:flex">
        <Image
          src="/brand/desires-mark.png"
          alt=""
          width={68}
          height={68}
          loading="eager"
          className="size-14 object-contain [print-color-adjust:exact]"
        />
        <div>
          <p className="text-lg font-bold uppercase">{companyName}</p>
          <p className="text-xs">Prepared {formatIsoDate(businessToday())}</p>
        </div>
      </div>
      <PageHeader
        title={title}
        description={`${description} ${period}.`}
        actions={<ExportMenu path={`/api/reports/${kind}`} query={exportQuery ?? range} />}
      />

      {range && (
        <div className="flex flex-col gap-4 print:hidden">
          <nav
            aria-label="Period"
            className="flex flex-wrap self-start rounded-3xl border border-brand-espresso/20 bg-surface-white p-1"
          >
            {quickRanges.map(({ label, from, to }) => (
              <Link
                key={label}
                href={`${path}?${new URLSearchParams({ from, to })}`}
                replace
                scroll={false}
                aria-current={label === currentRange?.label ? "page" : undefined}
                className="rounded-full px-4 py-2 text-sm font-medium text-brand-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange aria-[current=page]:bg-brand-orange aria-[current=page]:text-brand-black"
              >
                {label}
              </Link>
            ))}
          </nav>
          <DateRangeForm action={path} range={range} submitLabel="Show report" />
        </div>
      )}

      {filterControls}

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4 print:grid-flow-col print:auto-cols-fr print:grid-cols-none">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5 print:p-3">
            <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">{stat.label}</dt>
            <dd className="mt-2 font-heading text-xl tabular-nums print:text-sm">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {isEmpty ? (
        <EmptyState
          icon={ChartColumn}
          title="Nothing to report"
          description={range ? "There are no records in this date range." : "No records match this report."}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table
            className={`${tableClasses} ${denseTableClasses} md:min-w-3xl print:min-w-0 print:text-xs print:[&_td]:px-1.5 print:[&_th]:px-1.5`}
          >
            {children}
          </table>
        </div>
      )}
    </div>
  );
}
