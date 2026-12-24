import Link from "next/link";
import { DateRangeForm } from "@/components/date-range-form";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { listQuickRanges, type ReportRange } from "@/lib/reports";

type CustomerActivityProps = {
  customerId: number;
  range: ReportRange;
  activity: {
    boughtKobo: number;
    paidKobo: number;
    dueKobo: number;
    writtenOffKobo: number;
    creditKobo: number;
    creditClearedKobo: number;
    saleCount: number;
  };
};

export function CustomerActivity({ customerId, range, activity }: CustomerActivityProps) {
  const path = `/customers/${customerId}`;
  const quickRanges = listQuickRanges();
  const currentRange = quickRanges.find(({ from, to }) => from === range.from && to === range.to);
  const figures = [
    { label: "Total bought", value: formatKobo(activity.boughtKobo) },
    { label: "Paid on these sales", value: formatKobo(activity.paidKobo) },
    { label: "Still owed on these sales", value: formatKobo(activity.dueKobo) },
    ...[
      { label: "Written off", kobo: activity.writtenOffKobo },
      { label: "In credit", kobo: activity.creditKobo },
      { label: "Credit settled", kobo: activity.creditClearedKobo },
    ]
      .filter(({ kobo }) => kobo > 0)
      .map(({ label, kobo }) => ({ label, value: formatKobo(kobo) })),
    { label: "Sales", value: activity.saleCount.toLocaleString("en-NG") },
  ];

  return (
    <section
      aria-labelledby="customer-activity-heading"
      className="flex flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="customer-activity-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Bought in a period
          </h2>
          <p className="mt-1 text-sm text-brand-brown">
            Sales dated {formatIsoDate(range.from)} to {formatIsoDate(range.to)}
          </p>
        </div>
        <nav aria-label="Period" className="flex flex-wrap rounded-3xl border border-brand-espresso/20 p-1">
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
      </div>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-6">
        {figures.map((figure) => (
          <div key={figure.label}>
            <dt className="text-sm text-brand-brown">{figure.label}</dt>
            <dd className="mt-1 font-heading text-2xl tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <DateRangeForm action={path} range={range} submitLabel="Show period" />
    </section>
  );
}
