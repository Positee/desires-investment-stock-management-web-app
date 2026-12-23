import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { ReportControls, ReportFilters, type CsvValue } from "./report-tools";

export function ReportPage({ title, description, from, to, rows, children, filtered = true }: {
  title: string; description: string; from?: string; to?: string; rows: Record<string, CsvValue>[];
  children: ReactNode; filtered?: boolean;
}) {
  return <div className="flex flex-col gap-6">
    <PageHeader title={title} description={description} actions={<ReportControls rows={rows} />} />
    {filtered && <ReportFilters from={from} to={to} />}
    {children}
  </div>;
}

export function ReportSummary({ items }: { items: { label: string; value: string }[] }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{items.map(({ label, value }) =>
    <section key={label} className="rounded-2xl border border-brand-espresso/10 bg-surface-white p-5">
      <p className="text-sm text-brand-brown">{label}</p><p className="mt-2 font-heading text-2xl text-brand-espresso">{value}</p>
    </section>)}</div>;
}

export function ReportTable({ headers, children, empty }: { headers: string[]; children: ReactNode; empty: boolean }) {
  return <div className="overflow-x-auto rounded-3xl border border-brand-espresso/10 bg-surface-white">
    <table className="w-full min-w-160 text-left text-sm"><thead className="border-b border-brand-espresso/10"><tr>
      {headers.map((header) => <th key={header} className="px-4 py-3 font-heading text-xs tracking-[0.12em] text-brand-brown uppercase">{header}</th>)}
    </tr></thead><tbody className="divide-y divide-brand-espresso/5">{children}</tbody></table>
    {empty && <p className="px-4 py-8 text-center text-sm text-brand-brown">No records match this report.</p>}
  </div>;
}
