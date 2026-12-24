import { RecordPaymentButton, ReasonDialogButton } from "../balance-dialogs";
import { formatKobo } from "@/lib/money";
import { clearSaleCredit, recordSalePayment } from "./actions";

type SaleBalanceActionsProps = {
  sale: { id: number; customerName: string; amountDueKobo: number; creditKobo: number };
  isCompact?: boolean;
};

export function SaleBalanceActions({ sale, isCompact }: SaleBalanceActionsProps) {
  return (
    <>
      {sale.amountDueKobo > 0 && (
        <RecordPaymentButton
          amountDueKobo={sale.amountDueKobo}
          creditLabel="Credit owed to customer"
          isCompact={isCompact}
          recordPayment={recordSalePayment.bind(null, sale.id)}
        />
      )}
      {sale.creditKobo > 0 && (
        <ReasonDialogButton
          title="Clear credit"
          description={`Clear the ${formatKobo(sale.creditKobo)} owed to ${sale.customerName}. Do this once the money has been returned or used. The sale stays in the history.`}
          reasonHint="For example: refunded in cash, or used on another sale."
          isCompact={isCompact}
          submit={clearSaleCredit.bind(null, sale.id, sale.creditKobo)}
        />
      )}
    </>
  );
}
