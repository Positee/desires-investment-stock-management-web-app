import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { listExpenseTypes } from "@/lib/expenses";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { ExpenseForm } from "../expense-form";
import { getExpenseFormOptions } from "../queries";

export const metadata: Metadata = { title: "Record expense" };

export const instant = false;

export default async function NewExpensePage() {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const options = await getExpenseFormOptions(isSuperAdmin);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Record expenses" description="Add each item bought or payment made. Several can be saved together." />
      <ExpenseForm expenseTypes={listExpenseTypes(isSuperAdmin)} {...options} />
    </div>
  );
}
