import { formatKobo } from "@/lib/money";
import { ReasonDialogButton } from "../balance-dialogs";
import { writeOffCustomerBalance } from "./actions";

type WriteOffBalanceButtonProps = {
  customer: { id: number; name: string; outstandingKobo: number };
  isCompact?: boolean;
};

export function WriteOffBalanceButton({ customer, isCompact }: WriteOffBalanceButtonProps) {
  return (
    <ReasonDialogButton
      title="Write off balance"
      description={`Write off the ${formatKobo(customer.outstandingKobo)} ${customer.name} owes. They will owe ₦0.00, and their sales stay in the history. Only do this if the money won't be collected. If they have paid, record the payment on the sale instead.`}
      reasonHint="For example: the business closed, or agreed with the managing director."
      isCompact={isCompact}
      submit={writeOffCustomerBalance.bind(null, customer.id, customer.outstandingKobo)}
    />
  );
}
