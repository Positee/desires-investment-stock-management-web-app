import { RecordPaymentButton, ReasonDialogButton } from "../balance-dialogs";
import { formatKobo } from "@/lib/money";
import { clearPurchaseCredit, recordPurchasePayment } from "./actions";

type PurchaseBalanceActionsProps = {
  purchase: { id: number; supplierName: string; amountDueKobo: number; creditKobo: number };
  isCompact?: boolean;
};

export function PurchaseBalanceActions({ purchase, isCompact }: PurchaseBalanceActionsProps) {
  return (
    <>
      {purchase.amountDueKobo > 0 && (
        <RecordPaymentButton
          amountDueKobo={purchase.amountDueKobo}
          creditLabel="Credit with supplier"
          isCompact={isCompact}
          recordPayment={recordPurchasePayment.bind(null, purchase.id)}
        />
      )}
      {purchase.creditKobo > 0 && (
        <ReasonDialogButton
          title="Clear credit"
          description={`Clear the ${formatKobo(purchase.creditKobo)} held by ${purchase.supplierName}. Do this once the money has been returned to you or used. The purchase stays in the history.`}
          reasonHint="For example: refunded by transfer, or used on another purchase."
          isCompact={isCompact}
          submit={clearPurchaseCredit.bind(null, purchase.id, purchase.creditKobo)}
        />
      )}
    </>
  );
}
