import type { ReactNode } from "react";
import Form from "next/form";
import Image from "next/image";
import { ChartColumn, FileSpreadsheet } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { denseTableClasses, tableClasses, tableWrapperClasses } from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import { businessToday, formatIsoDate } from "@/lib/dates";
import type { ReportKind, ReportRange } from "@/lib/reports";
import { getCompanyDetails } from "../settings/company/queries";

type ReportPageProps = {
  kind: ReportKind;
  title: string;
  description: string;
  range?: ReportRange;
  stats: { label: string; value: string }[];
  isEmpty: boolean;
  children: ReactNode;
};

export async function ReportPage({ kind, title, description, range, stats, isEmpty, children }: ReportPageProps) {
  const { companyName } = await getCompanyDetails();
  const exportQuery = range ? `?${new URLSearchParams(range)}` : "";
  const period = range
    ? `${formatIsoDate(range.from)} to ${formatIsoDate(range.to)}`
    : `As of ${formatIsoDate(businessToday())}`;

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
        actions={
          <div className="flex flex-wrap gap-3 print:hidden">
            <PrintButton />
            <a href={`/api/reports/${kind}${exportQuery}`} download className={buttonClasses("secondary")}>
              <FileSpreadsheet className="size-5" aria-hidden />
              Download Excel
            </a>
          </div>
        }
      />

      {range && (
        <Form action={`/reports/${kind}`} className="flex flex-wrap items-start gap-4 print:hidden">
          <TextField
            key={`from-${range.from}`}
            id="report-from"
            name="from"
            label="From"
            type="date"
            max={businessToday()}
            defaultValue={range.from}
          />
          <TextField
            key={`to-${range.to}`}
            id="report-to"
            name="to"
            label="To"
            type="date"
            max={businessToday()}
            defaultValue={range.to}
          />
          <Button type="submit" variant="secondary" className="h-14">
            Show report
          </Button>
        </Form>
      )}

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
          description={range ? "There are no records in this date range." : "There are no active products yet."}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} ${denseTableClasses} md:min-w-3xl print:min-w-0 print:text-xs`}>{children}</table>
        </div>
      )}
    </div>
  );
}
