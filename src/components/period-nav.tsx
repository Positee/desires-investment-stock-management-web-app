import Link from "next/link";
import { listQuickRanges, type ReportRange } from "@/lib/reports";

type PeriodNavProps = { path: string; range: ReportRange };

export function PeriodNav({ path, range }: PeriodNavProps) {
  const quickRanges = listQuickRanges();
  const currentRange = quickRanges.find(({ from, to }) => from === range.from && to === range.to);

  return (
    <nav
      aria-label="Period"
      className="flex flex-wrap self-start rounded-3xl border border-brand-espresso/20 bg-surface-white p-1 print:hidden"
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
  );
}
