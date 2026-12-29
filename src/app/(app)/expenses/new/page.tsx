import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { listExpenseTypes } from "@/lib/expenses";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { ExpenseForm } from "../expense-form";
import { getRecipientSuggestions } from "../queries";

export const metadata: Metadata = { title: "Record expense" };

export const instant = false;

export default async function NewExpensePage() {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const recipients = await getRecipientSuggestions(isSuperAdmin);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Record expense" description="Who was paid, what for, and how much." />
      <ExpenseForm expenseTypes={listExpenseTypes(isSuperAdmin)} recipients={recipients} />
    </div>
  );
}
