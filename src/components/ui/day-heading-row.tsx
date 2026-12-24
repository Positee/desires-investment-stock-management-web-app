type DayHeadingRowProps = { label: string; columnCount: number };

export function DayHeadingRow({ label, columnCount }: DayHeadingRowProps) {
  return (
    <tr className="break-after-avoid max-md:block">
      <th
        scope="colgroup"
        colSpan={columnCount}
        className="bg-surface-cream px-4 py-2 text-left font-heading text-sm font-medium text-brand-espresso max-md:block max-md:rounded-full"
      >
        {label}
      </th>
    </tr>
  );
}
