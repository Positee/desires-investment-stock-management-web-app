import { describeExpense, formatExpenseReference } from "@/lib/expenses";
import { formatKobo } from "@/lib/money";
import { ReasonDialogButton } from "../balance-dialogs";
import { voidExpense } from "./actions";

type VoidExpenseButtonProps = {
  expense: { id: number; recipient: string | null; description: string | null; totalKobo: number; staffId: number | null };
};

export function VoidExpenseButton({ expense }: VoidExpenseButtonProps) {
  return (
    <ReasonDialogButton
      title="Void expense"
      description={`Void ${formatExpenseReference(expense.id)} (${describeExpense(expense)}, ${formatKobo(expense.totalKobo)}). It stays in the list marked as voided and stops counting in the totals and reports.${expense.staffId ? " It is also taken off the loan on their staff record." : ""} This can't be undone.`}
      reasonHint="For example: entered twice, or the wrong amount."
      isCompact
      submit={voidExpense.bind(null, expense.id)}
    />
  );
}
