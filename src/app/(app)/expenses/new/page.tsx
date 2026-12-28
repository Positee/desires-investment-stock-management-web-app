import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { businessToday } from "@/lib/dates";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { ExpenseForm } from "../expense-form";
import { getRecipientSuggestions } from "../queries";

export const metadata: Metadata = { title: "Record expense" };
export const instant = false;

export default async function NewExpensePage() {
  const user = await getCurrentUser();
  const recipients = await getRecipientSuggestions(user.role === ROLES.superAdmin);
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Record expense" description="Who was paid, what for, how much and at what rate." />
      <ExpenseForm today={businessToday()} recipients={recipients} />
    </div>
  );
}
