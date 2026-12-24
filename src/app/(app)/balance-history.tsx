import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { BALANCE_ENTRY_LABELS, type BalanceEntryKind } from "@/lib/balances";
import { formatBusinessDateTime } from "@/lib/dates";
import { formatKobo } from "@/lib/money";

type BalanceEntry = {
  id: number;
  kind: BalanceEntryKind;
  amountKobo: number;
  reason: string | null;
  createdAt: Date;
  recordedBy: string;
};

type BalanceHistoryProps = {
  entries: BalanceEntry[];
  amountPaidKobo: number;
  firstPaymentLabel: string;
};

export function BalanceHistory({ entries, amountPaidKobo, firstPaymentLabel }: BalanceHistoryProps) {
  if (entries.length === 0) return null;
  const laterPaymentsKobo = entries.reduce(
    (total, entry) => (entry.kind === "payment" ? total + entry.amountKobo : total),
    0,
  );

  return (
    <section aria-labelledby="balance-history-heading" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2
          id="balance-history-heading"
          className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
        >
          Payments and balance changes
        </h2>
        <p className="mt-2 text-sm text-brand-brown">
          {firstPaymentLabel}: {formatKobo(amountPaidKobo - laterPaymentsKobo)}
        </p>
      </div>
      <div className={tableWrapperClasses}>
        <table className={`${tableClasses} md:min-w-xl`}>
          <thead className={tableHeadClasses}>
            <tr>
              <th scope="col" className={headerCellClasses}>What happened</th>
              <th scope="col" className={headerCellClasses}>When</th>
              <th scope="col" className={headerCellClasses}>Recorded by</th>
              <th scope="col" className={`${headerCellClasses} text-right`}>Amount</th>
            </tr>
          </thead>
          <tbody className={tableBodyClasses}>
            {entries.map((entry) => (
              <tr key={entry.id} className={tableRowClasses}>
                <td className={primaryCellClasses}>
                  <span className="font-medium">{BALANCE_ENTRY_LABELS[entry.kind]}</span>
                  {entry.reason && <span className="block text-sm text-brand-brown">{entry.reason}</span>}
                </td>
                <td data-label="When" className={cellClasses}>{formatBusinessDateTime(entry.createdAt)}</td>
                <td data-label="Recorded by" className={cellClasses}>{entry.recordedBy}</td>
                <td data-label="Amount" className={`${numberCellClasses} font-medium`}>{formatKobo(entry.amountKobo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
