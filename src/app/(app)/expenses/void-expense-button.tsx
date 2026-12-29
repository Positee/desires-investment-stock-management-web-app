import { formatExpenseReference } from "@/lib/expenses";
import { formatKobo } from "@/lib/money";
import { ReasonDialogButton } from "../balance-dialogs";
import { voidExpense } from "./actions";

type VoidExpenseButtonProps = { expense: { id: number; recipient: string; totalKobo: number } };

export function VoidExpenseButton({ expense }: VoidExpenseButtonProps) {
  return (
    <ReasonDialogButton
      title="Void expense"
      description={`Void ${formatExpenseReference(expense.id)}, ${formatKobo(expense.totalKobo)} to ${expense.recipient}. It stays in the list marked as voided and stops counting in the totals and reports. This can't be undone.`}
      reasonHint="For example: entered twice, or the wrong amount."
      isCompact
      submit={voidExpense.bind(null, expense.id)}
    />
  );
}
