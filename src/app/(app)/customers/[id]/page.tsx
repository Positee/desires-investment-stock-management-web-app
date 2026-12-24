import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, ShoppingCart } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import {
  amountDueCellClasses,
  desktopOnlyCellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatBusinessDateTime, formatIsoDate, toBusinessDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { formatSaleNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";
import { CustomerTypeBadge } from "../customer-type-badge";
import { ArchiveButton } from "../../archive-button";
import { ReasonDialogButton } from "../../balance-dialogs";
import { setCustomerArchived, writeOffCustomerBalance } from "../actions";
import { getCustomer, getCustomerWriteOffs, getRecentCustomerSales } from "../queries";

export const metadata: Metadata = { title: "Customer" };

export const instant = false;

const linkClasses =
  "rounded-md text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

export default async function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const customerId = Number((await params).id);
  if (!Number.isSafeInteger(customerId) || customerId < 1) notFound();

  const [customer, recentSales, writeOffs] = await Promise.all([
    getCustomer(customerId),
    getRecentCustomerSales(customerId),
    getCustomerWriteOffs(customerId),
  ]);
  if (!customer) notFound();

  const isArchived = customer.archivedAt !== null;
  const isOverLimit = customer.creditLimitKobo !== null && customer.outstandingKobo > customer.creditLimitKobo;
  const stats = [
    {
      label: "Owes",
      value: formatKobo(customer.outstandingKobo),
      note:
        customer.creditLimitKobo === null
          ? "No credit limit"
          : `${isOverLimit ? "Over" : "Within"} a ${formatKobo(customer.creditLimitKobo)} limit`,
      isWarning: isOverLimit,
    },
    ...(customer.creditKobo > 0
      ? [{ label: "In credit", value: formatKobo(customer.creditKobo), note: "Overpaid on their sales", isWarning: true }]
      : []),
    { label: "Total bought", value: formatKobo(customer.totalBoughtKobo), note: "All completed sales" },
    { label: "Sales", value: customer.saleCount.toLocaleString("en-NG"), note: "Completed sales" },
    {
      label: "Last sale",
      value: customer.lastSaleDate ? formatIsoDate(customer.lastSaleDate) : "Never",
      note: customer.lastSaleDate ? "Most recent purchase" : "Hasn't bought yet",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <Link href="/customers" className={`inline-flex items-center gap-2 self-start text-sm font-medium ${linkClasses}`}>
        <ArrowLeft className="size-4" aria-hidden />
        All customers
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          <CustomerTypeBadge customerType={customer.customerType} />
          <h1 className="font-heading text-3xl text-brand-espresso">{customer.name}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`/customers/${customer.id}/edit`} variant="secondary">
            <Pencil className="size-5" aria-hidden />
            Edit
          </ButtonLink>
          {isSuperAdmin && customer.outstandingKobo > 0 && (
            <ReasonDialogButton
              title="Write off balance"
              description={`Write off the ${formatKobo(customer.outstandingKobo)} ${customer.name} owes. They will owe ₦0.00, and their sales stay in the history. Only do this if the money won't be collected. If they have paid, record the payment on the sale instead.`}
              reasonHint="For example: the business closed, or agreed with the managing director."
              submit={writeOffCustomerBalance.bind(null, customer.id, customer.outstandingKobo)}
            />
          )}
          {isSuperAdmin && (
            <ArchiveButton
              name={customer.name}
              isArchived={isArchived}
              usedIn="sales"
              setArchived={setCustomerArchived.bind(null, customer.id)}
            />
          )}
        </div>
      </header>

      {isArchived && (
        <p className="rounded-2xl bg-brand-espresso/5 px-5 py-3 text-sm text-brand-espresso">
          This customer is archived. They&apos;re hidden from new sales, but past records still show them.
        </p>
      )}

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
            <dt className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">{stat.label}</dt>
            <dd className="mt-2 font-heading text-2xl tabular-nums">{stat.value}</dd>
            <dd className={`mt-1 text-sm ${stat.isWarning ? "font-medium text-status-warning" : "text-brand-brown"}`}>
              {stat.note}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
        <section
          aria-labelledby="customer-details-heading"
          className="flex flex-col gap-5 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6"
        >
          <h2 id="customer-details-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Details
          </h2>
          <dl className="flex flex-col gap-4">
            <div>
              <dt className="text-sm text-brand-brown">Phone</dt>
              <dd className="font-medium">
                {customer.phone ? (
                  <a href={`tel:${customer.phone}`} className={linkClasses}>
                    {customer.phone}
                  </a>
                ) : (
                  "Not given"
                )}
                {customer.additionalPhones.map((phone) => (
                  <a key={phone} href={`tel:${phone}`} className={`mt-1 block ${linkClasses}`}>
                    {phone}
                  </a>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Email</dt>
              <dd className="font-medium break-words">
                {customer.email ? (
                  <a href={`mailto:${customer.email}`} className={linkClasses}>
                    {customer.email}
                  </a>
                ) : (
                  "Not given"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Address</dt>
              <dd className="font-medium">{customer.address ?? "Not given"}</dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Notes</dt>
              <dd className="whitespace-pre-line">{customer.notes ?? "No notes yet."}</dd>
            </div>
            <div>
              <dt className="text-sm text-brand-brown">Added</dt>
              <dd>
                {formatIsoDate(toBusinessDate(customer.createdAt))} by {customer.createdBy}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="customer-sales-heading" className="flex min-w-0 flex-col gap-4">
          <h2 id="customer-sales-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Recent sales
          </h2>
          {recentSales.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="No sales yet"
              description="Sales to this customer will show up here."
              action={<ButtonLink href="/sales/new">Record a sale</ButtonLink>}
            />
          ) : (
            <div className={tableWrapperClasses}>
              <table className={`${tableClasses} md:min-w-xl`}>
                <thead className={tableHeadClasses}>
                  <tr>
                    <th scope="col" className={headerCellClasses}>Sale</th>
                    <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
                    <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                    <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                    <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
                  </tr>
                </thead>
                <tbody className={tableBodyClasses}>
                  {recentSales.map((sale) => (
                    <LinkedRow key={sale.id} href={`/sales/${sale.id}`}>
                      <td className={`${primaryCellClasses} font-medium whitespace-nowrap`}>
                        <Link href={`/sales/${sale.id}`} className={rowLinkClasses}>
                          {formatSaleNumber(sale.id)}
                        </Link>
                        <span className="block text-xs font-normal text-brand-brown">{formatIsoDate(sale.saleDate)}</span>
                      </td>
                      <td className={`${desktopOnlyCellClasses} text-right tabular-nums`}>{sale.itemCount}</td>
                      <td data-label="Total" className={`${numberCellClasses} font-medium`}>{formatKobo(sale.totalKobo)}</td>
                      <td data-label="Paid" className={numberCellClasses}>{formatKobo(sale.amountPaidKobo)}</td>
                      <td data-label="Due" className={amountDueCellClasses(sale.amountDueKobo)}>
                        <span>
                          {sale.amountDueKobo > 0 ? formatKobo(sale.amountDueKobo) : "—"}
                          {sale.creditKobo > 0 && (
                            <span className="block text-xs font-medium text-status-warning">
                              {formatKobo(sale.creditKobo)} credit
                            </span>
                          )}
                        </span>
                      </td>
                    </LinkedRow>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {writeOffs.length > 0 && (
        <section aria-labelledby="customer-write-offs-heading" className="flex flex-col gap-4">
          <h2
            id="customer-write-offs-heading"
            className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
          >
            Balances written off
          </h2>
          <ul className="flex flex-col divide-y divide-brand-espresso/5 rounded-3xl border border-brand-espresso/10 bg-surface-white px-6">
            {writeOffs.map((writeOff) => (
              <li key={writeOff.id} className="flex flex-wrap items-baseline justify-between gap-2 py-4">
                <div>
                  <Link href={`/sales/${writeOff.saleId}`} className={`font-medium ${linkClasses}`}>
                    {formatSaleNumber(writeOff.saleId)}
                  </Link>
                  <p>{writeOff.reason}</p>
                  <p className="text-sm text-brand-brown">
                    {formatBusinessDateTime(writeOff.createdAt)} by {writeOff.recordedBy}
                  </p>
                </div>
                <p className="font-medium tabular-nums">{formatKobo(writeOff.amountKobo)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
