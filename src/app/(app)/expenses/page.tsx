import type { Metadata } from "next";
import { Plus, ReceiptText, SearchX } from "lucide-react";
import { DateRangeForm } from "@/components/date-range-form";
import { PeriodNav } from "@/components/period-nav";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
import {
  cellClasses,
  denseTableClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { EXPENSE_TYPE_LABELS, formatExpenseQuantity, formatExpenseReference } from "@/lib/expenses";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { readReportRange } from "@/lib/reports";
import { getCurrentUser } from "@/lib/session";
import { EXPENSES_PAGE_SIZE, getExpensesPage } from "./queries";
import { VoidExpenseButton } from "./void-expense-button";

export const metadata: Metadata = { title: "Expenses" };

export const instant = false;

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const params = await searchParams;
  const range = readReportRange(params.from, params.to);
  const page = parsePageParam(params.page);
  const { rows, totalExpenses, spentKobo } = await getExpensesPage(range, isSuperAdmin, page);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Expenses"
        description={
          isSuperAdmin
            ? "Money paid out, such as fuel, repairs, salaries and loans."
            : "Money paid out, such as fuel and repairs. Salaries and loans are only shown to super admins."
        }
        actions={
          <div className="flex flex-wrap gap-3">
            {isSuperAdmin && (
              <ButtonLink href={`/reports/expenses?${new URLSearchParams(range)}`} variant="secondary">
                Expenses report
              </ButtonLink>
            )}
            <ButtonLink href="/expenses/new">
              <Plus className="size-5" aria-hidden />
              Record expense
            </ButtonLink>
          </div>
        }
      />

      <div className="flex flex-col gap-4">
        <PeriodNav path="/expenses" range={range} />
        <DateRangeForm action="/expenses" range={range} submitLabel="Show expenses" />
      </div>

      <dl className="self-start rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
        <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">Total spent</dt>
        <dd className="mt-2 font-heading text-2xl tabular-nums">{formatKobo(spentKobo)}</dd>
        <dd className="mt-1 text-sm text-brand-brown">
          {formatIsoDate(range.from)} to {formatIsoDate(range.to)}
        </dd>
      </dl>

      {rows.length === 0 && totalExpenses > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No expenses on this page"
          description="This page number is past the end of the list."
          action={
            <ButtonLink href={`/expenses?${new URLSearchParams(range)}`} variant="secondary">
              Go to page 1
            </ButtonLink>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No expenses in this period"
          description="Expenses dated in this period will show up here."
          action={<ButtonLink href="/expenses/new">Record an expense</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} ${denseTableClasses} md:min-w-4xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Expense</th>
                <th scope="col" className={headerCellClasses}>Date</th>
                <th scope="col" className={headerCellClasses}>Recipient</th>
                <th scope="col" className={headerCellClasses}>Type</th>
                <th scope="col" className={headerCellClasses}>Description</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Quantity</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Rate</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                {isSuperAdmin && (
                  <th scope="col" className={headerCellClasses}>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((expense) => (
                <tr key={expense.id} className={tableRowClasses}>
                  <td className={`${primaryCellClasses} font-medium whitespace-nowrap`}>
                    {formatExpenseReference(expense.id)}
                  </td>
                  <td data-label="Date" className={`${cellClasses} whitespace-nowrap`}>
                    <span>
                      {formatIsoDate(expense.expenseDate)}
                      <span className="block text-xs text-brand-brown">by {expense.recordedBy}</span>
                    </span>
                  </td>
                  <td data-label="Recipient" className={cellClasses}>{expense.recipient ?? "—"}</td>
                  <td data-label="Type" className={cellClasses}>{EXPENSE_TYPE_LABELS[expense.expenseType]}</td>
                  <td data-label="Description" className={cellClasses}>{expense.description ?? "—"}</td>
                  <td data-label="Quantity" className={numberCellClasses}>{formatExpenseQuantity(expense.quantity)}</td>
                  <td data-label="Rate" className={numberCellClasses}>{formatKobo(expense.rateKobo)}</td>
                  <td data-label="Total" className={`${numberCellClasses} font-medium`}>
                    <span>
                      <span className={expense.voidedAt ? "text-brand-espresso/60 line-through" : ""}>
                        {formatKobo(expense.totalKobo)}
                      </span>
                      {expense.voidedAt && (
                        <span className="block text-xs text-status-error">Voided: {expense.voidReason}</span>
                      )}
                    </span>
                  </td>
                  {isSuperAdmin && (
                    <td className="px-4 py-3 whitespace-nowrap max-md:p-0 max-md:pt-1">
                      {!expense.voidedAt && <VoidExpenseButton expense={expense} />}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationNav
        label="Expense pages"
        basePath="/expenses"
        page={page}
        pageCount={Math.ceil(totalExpenses / EXPENSES_PAGE_SIZE)}
        query={range}
      />
    </div>
  );
}
