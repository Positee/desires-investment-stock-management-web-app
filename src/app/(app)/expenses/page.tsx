import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Receipt, SearchX } from "lucide-react";
import { DateRangeForm } from "@/components/date-range-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav, parsePageParam } from "@/components/ui/pagination-nav";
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
import { formatIsoDate } from "@/lib/dates";
import { expenseTypeLabel, formatExpenseQuantity, formatExpenseReference } from "@/lib/expenses";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { listQuickRanges, readReportRange } from "@/lib/reports";
import { getCurrentUser } from "@/lib/session";
import { DeleteExpenseButton } from "./delete-expense-button";
import { EXPENSES_PAGE_SIZE, getExpensesPage } from "./queries";

export const metadata: Metadata = { title: "Expenses" };
export const instant = false;

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const range = readReportRange(params.from, params.to);
  const page = parsePageParam(params.page);
  const isSuperAdmin = user.role === ROLES.superAdmin;
  const quickRanges = listQuickRanges();
  const currentRange = quickRanges.find(({ from, to }) => from === range.from && to === range.to);

  const { rows, summary } = await getExpensesPage(range, page);
  const query = { from: range.from, to: range.to };
  const periodLabel = `${formatIsoDate(range.from)} to ${formatIsoDate(range.to)}`;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Expenses"
        description="Money paid out: fuel, carriage, repairs, salaries and more."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <ButtonLink href={`/reports/expenses?${new URLSearchParams(query)}`} variant="secondary">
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
        <nav
          aria-label="Period"
          className="flex flex-wrap self-start rounded-3xl border border-brand-espresso/20 bg-surface-white p-1"
        >
          {quickRanges.map(({ label, from, to }) => (
            <Link
              key={label}
              href={`/expenses?${new URLSearchParams({ from, to })}`}
              replace
              scroll={false}
              aria-current={label === currentRange?.label ? "page" : undefined}
              className="rounded-full px-4 py-2 text-sm font-medium text-brand-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange aria-[current=page]:bg-brand-orange aria-[current=page]:text-brand-black"
            >
              {label}
            </Link>
          ))}
        </nav>
        <DateRangeForm action="/expenses" range={range} submitLabel="Show expenses" />
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
          <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">Expenses</dt>
          <dd className="mt-2 font-heading text-2xl tabular-nums">{summary.count.toLocaleString("en-NG")}</dd>
          <dd className="mt-1 text-sm text-brand-brown">{periodLabel}</dd>
        </div>
        <div className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
          <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">Total spent</dt>
          <dd className="mt-2 font-heading text-2xl tabular-nums">{formatKobo(summary.totalKobo)}</dd>
          <dd className="mt-1 text-sm text-brand-brown">{periodLabel}</dd>
        </div>
      </dl>

      {rows.length === 0 && summary.count > 0 ? (
        <EmptyState
          icon={SearchX}
          title="No expenses on this page"
          description="This page number is past the end of the list."
          action={<ButtonLink href="/expenses" variant="secondary">Go to page 1</ButtonLink>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No expenses in this period"
          description="Record fuel, carriage, repairs, salaries and other payments here."
          action={<ButtonLink href="/expenses/new">Record expense</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-[780px]`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Expense</th>
                <th scope="col" className={headerCellClasses}>Recipient</th>
                <th scope="col" className={headerCellClasses}>Type</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Qty × Rate</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                {isSuperAdmin && <th scope="col" className={`${headerCellClasses} text-right`}>Actions</th>}
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {rows.map((expense) => (
                <tr key={expense.id} className={tableRowClasses}>
                  <td className={`${primaryCellClasses} whitespace-nowrap`}>
                    <p className="font-semibold text-brand-espresso">{formatExpenseReference(expense.id)}</p>
                    <p className="mt-0.5 text-xs text-brand-brown">{formatIsoDate(expense.expenseDate)}</p>
                  </td>
                  <td data-label="Recipient" className={cellClasses}>
                    <div>
                      <p className="font-medium text-brand-espresso">{expense.recipient}</p>
                      {expense.description && (
                        <p className="mt-0.5 max-w-64 text-xs text-brand-brown">{expense.description}</p>
                      )}
                    </div>
                  </td>
                  <td data-label="Type" className={`${cellClasses} whitespace-nowrap`}>
                    <span className="inline-flex rounded-full bg-surface-cream px-2.5 py-1 text-xs font-medium text-brand-espresso">
                      {expenseTypeLabel(expense.expenseType)}
                    </span>
                  </td>
                  <td data-label="Qty × Rate" className={`${numberCellClasses} text-brand-brown`}>
                    {formatExpenseQuantity(expense.quantity)} × {formatKobo(expense.rateKobo)}
                  </td>
                  <td data-label="Total" className={`${numberCellClasses} font-semibold text-brand-espresso`}>
                    {formatKobo(expense.totalKobo)}
                  </td>
                  {isSuperAdmin && (
                    <td data-row-actions className="px-4 py-3 text-right whitespace-nowrap max-md:p-0 max-md:pt-1">
                      <DeleteExpenseButton
                        id={expense.id}
                        label={formatExpenseReference(expense.id)}
                        confirmMessage={`Delete ${formatExpenseReference(expense.id)} (${formatKobo(expense.totalKobo)} to ${expense.recipient})? This cannot be undone.`}
                      />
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
        pageCount={Math.ceil(summary.count / EXPENSES_PAGE_SIZE)}
        query={query}
      />
    </div>
  );
}
