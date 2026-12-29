import { DateRangeForm } from "@/components/date-range-form";
import { PeriodNav } from "@/components/period-nav";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import type { ReportRange } from "@/lib/reports";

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
        <PeriodNav path={path} range={range} />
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
