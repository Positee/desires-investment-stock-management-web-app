import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Package, Pencil, Truck } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import {
  amountDueCellClasses,
  cellClasses,
  desktopOnlyCellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate, toBusinessDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { formatProductCode, formatQuantity } from "@/lib/products";
import { formatPurchaseReference } from "@/lib/purchases";
import { readReportRange } from "@/lib/reports";
import { getCurrentUser } from "@/lib/session";
import { ArchiveButton } from "../../archive-button";
import { ProductThumbnail } from "../../products/product-thumbnail";
import { setSupplierArchived } from "../actions";
import {
  getRecentSupplierPurchases,
  getSupplier,
  getSupplierBoughtProducts,
  getSupplierContacts,
  getSupplierOfferedProducts,
  getSupplierPurchaseActivity,
  getSupplierSalesActivity,
} from "../queries";
import { SupplierActivity } from "./supplier-activity";

export const metadata: Metadata = { title: "Supplier" };

export const instant = false;

const linkClasses =
  "rounded-md text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";
const panelClasses = "flex flex-col gap-5 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6";
const sectionHeadingClasses = "font-heading text-xs tracking-[0.15em] text-brand-brown uppercase";

function PhoneLink({ phone }: { phone: string | null }) {
  if (!phone) return "Not given";
  return (
    <a href={`tel:${phone}`} className={linkClasses}>
      {phone}
    </a>
  );
}

function EmailLink({ email }: { email: string | null }) {
  if (!email) return "Not given";
  return (
    <a href={`mailto:${email}`} className={`break-words ${linkClasses}`}>
      {email}
    </a>
  );
}

export default async function SupplierPage({ params, searchParams }: PageProps<"/suppliers/[id]">) {
  const isSuperAdmin = (await getCurrentUser()).role === ROLES.superAdmin;
  const supplierId = Number((await params).id);
  if (!Number.isSafeInteger(supplierId) || supplierId < 1) notFound();
  const query = await searchParams;
  const range = readReportRange(query.from, query.to);

  const [
    supplier,
    contacts,
    offeredProducts,
    boughtProducts,
    recentPurchases,
    purchaseActivity,
    salesActivity,
  ] = await Promise.all([
    getSupplier(supplierId),
    getSupplierContacts(supplierId),
    getSupplierOfferedProducts(supplierId),
    getSupplierBoughtProducts(supplierId),
    getRecentSupplierPurchases(supplierId),
    getSupplierPurchaseActivity(supplierId, range),
    isSuperAdmin ? getSupplierSalesActivity(supplierId, range) : null,
  ]);
  if (!supplier) notFound();

  const isArchived = supplier.archivedAt !== null;
  const stats = [
    {
      label: "You owe",
      value: formatKobo(supplier.outstandingKobo),
      note: supplier.outstandingKobo > 0 ? "Unpaid on recorded purchases" : "Nothing owed",
    },
    ...(supplier.creditKobo > 0
      ? [{ label: "Your credit", value: formatKobo(supplier.creditKobo), note: "Overpaid on recorded purchases" }]
      : []),
    { label: "Total supplied", value: formatKobo(supplier.totalSuppliedKobo), note: "All completed purchases" },
    { label: "Paid", value: formatKobo(supplier.amountPaidKobo), note: "Across those purchases" },
    {
      label: "Last purchase",
      value: supplier.lastPurchaseDate ? formatIsoDate(supplier.lastPurchaseDate) : "Never",
      note:
        supplier.purchaseCount > 0
          ? `${supplier.purchaseCount.toLocaleString("en-NG")} purchase${supplier.purchaseCount === 1 ? "" : "s"}`
          : "Nothing bought yet",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <Link href="/suppliers" className={`inline-flex items-center gap-2 self-start text-sm font-medium ${linkClasses}`}>
        <ArrowLeft className="size-4" aria-hidden />
        All suppliers
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1 className="font-heading text-3xl text-brand-espresso">{supplier.name}</h1>
          {supplier.description && <p className="whitespace-pre-line text-brand-brown">{supplier.description}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`/suppliers/${supplier.id}/edit`} variant="secondary">
            <Pencil className="size-5" aria-hidden />
            Edit
          </ButtonLink>
          {isSuperAdmin && (
            <ArchiveButton
              name={supplier.name}
              isArchived={isArchived}
              usedIn="purchases"
              setArchived={setSupplierArchived.bind(null, supplier.id)}
            />
          )}
        </div>
      </header>

      {isArchived && (
        <p className="rounded-2xl bg-brand-espresso/5 px-5 py-3 text-sm text-brand-espresso">
          This supplier is archived. They&apos;re hidden from new purchases, but past records still show them.
        </p>
      )}

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-5">
            <dt className={sectionHeadingClasses}>{stat.label}</dt>
            <dd className="mt-2 font-heading text-2xl tabular-nums">{stat.value}</dd>
            <dd className="mt-1 text-sm text-brand-brown">{stat.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="supplier-details-heading" className={panelClasses}>
            <h2 id="supplier-details-heading" className={sectionHeadingClasses}>
              Details
            </h2>
            <dl className="flex flex-col gap-4">
              <div>
                <dt className="text-sm text-brand-brown">Phone</dt>
                <dd className="font-medium">
                  <PhoneLink phone={supplier.phone} />
                </dd>
              </div>
              <div>
                <dt className="text-sm text-brand-brown">Email</dt>
                <dd className="font-medium">
                  <EmailLink email={supplier.email} />
                </dd>
              </div>
              <div>
                <dt className="text-sm text-brand-brown">Address</dt>
                <dd className="font-medium">{supplier.address ?? "Not given"}</dd>
              </div>
              <div>
                <dt className="text-sm text-brand-brown">Added</dt>
                <dd>
                  {formatIsoDate(toBusinessDate(supplier.createdAt))} by {supplier.createdBy}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="supplier-contacts-heading" className={panelClasses}>
            <h2 id="supplier-contacts-heading" className={sectionHeadingClasses}>
              Contact people
            </h2>
            {contacts.length === 0 ? (
              <p className="text-sm text-brand-brown">No contact people yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-brand-espresso/5">
                {contacts.map((contact) => (
                  <li key={contact.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                    <span className="font-medium">{contact.name}</span>
                    {contact.phone && (
                      <span className="text-sm">
                        <PhoneLink phone={contact.phone} />
                      </span>
                    )}
                    {contact.email && (
                      <span className="text-sm">
                        <EmailLink email={contact.email} />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="supplier-notes-heading" className={panelClasses}>
            <h2 id="supplier-notes-heading" className={sectionHeadingClasses}>
              Notes
            </h2>
            <p className="whitespace-pre-line">{supplier.notes ?? "No notes yet."}</p>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <SupplierActivity
            supplierId={supplier.id}
            range={range}
            purchases={purchaseActivity}
            sales={salesActivity}
          />

          <section aria-labelledby="supplier-offered-heading" className="flex flex-col gap-4">
            <h2 id="supplier-offered-heading" className={sectionHeadingClasses}>
              Products they supply
            </h2>
            {offeredProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No products listed yet"
                description="Edit this supplier to list the products they supply."
                action={
                  <ButtonLink href={`/suppliers/${supplier.id}/edit`} variant="secondary">
                    Add products
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {offeredProducts.map((product) => (
                  <li key={product.id}>
                    <Link
                      href={`/products/${product.id}`}
                      className="flex h-full items-center gap-4 rounded-3xl border border-brand-espresso/10 bg-surface-white p-4 transition-colors hover:bg-surface-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
                    >
                      <ProductThumbnail productId={product.id} pictureUpdatedAt={product.pictureUpdatedAt} size="large" />
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="font-medium">{product.name}</span>
                        <span className="text-xs text-brand-brown">{formatProductCode(product.id)}</span>
                        {product.archivedAt && (
                          <span className="inline-flex self-start rounded-full bg-brand-espresso/10 px-2.5 py-0.5 text-xs font-medium">
                            Archived
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="supplier-bought-heading" className="flex flex-col gap-4">
            <h2 id="supplier-bought-heading" className={sectionHeadingClasses}>
              Products bought from them
            </h2>
            {boughtProducts.length === 0 ? (
              <p className="text-sm text-brand-brown">Nothing bought from this supplier yet.</p>
            ) : (
              <div className={tableWrapperClasses}>
                <table className={`${tableClasses} md:min-w-xl`}>
                  <thead className={tableHeadClasses}>
                    <tr>
                      <th scope="col" className={headerCellClasses}>Product</th>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Total received</th>
                      <th scope="col" className={headerCellClasses}>Last bought</th>
                    </tr>
                  </thead>
                  <tbody className={tableBodyClasses}>
                    {boughtProducts.map((product) => (
                      <tr key={product.id} className={tableRowClasses}>
                        <td className={primaryCellClasses}>
                          <Link
                            href={`/products/${product.id}`}
                            className={`flex items-center gap-3 font-medium ${rowLinkClasses}`}
                          >
                            <ProductThumbnail
                              productId={product.id}
                              pictureUpdatedAt={product.pictureUpdatedAt}
                              size="small"
                            />
                            {product.name}
                          </Link>
                        </td>
                        <td data-label="Total received" className={`${numberCellClasses} whitespace-nowrap`}>
                          {formatQuantity(product.totalQuantity, product.packageType)}
                        </td>
                        <td data-label="Last bought" className={`${cellClasses} whitespace-nowrap`}>
                          {product.lastPurchaseDate ? formatIsoDate(product.lastPurchaseDate) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="supplier-purchases-heading" className="flex flex-col gap-4">
            <h2 id="supplier-purchases-heading" className={sectionHeadingClasses}>
              Recent purchases
            </h2>
            {recentPurchases.length === 0 ? (
              <EmptyState
                icon={Truck}
                title="No purchases yet"
                description="Purchases from this supplier will show up here."
                action={<ButtonLink href="/purchases/new">Record a purchase</ButtonLink>}
              />
            ) : (
              <div className={tableWrapperClasses}>
                <table className={`${tableClasses} md:min-w-xl`}>
                  <thead className={tableHeadClasses}>
                    <tr>
                      <th scope="col" className={headerCellClasses}>Reference</th>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Items</th>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Total</th>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Paid</th>
                      <th scope="col" className={`${headerCellClasses} text-right`}>Due</th>
                    </tr>
                  </thead>
                  <tbody className={tableBodyClasses}>
                    {recentPurchases.map((purchase) => (
                      <LinkedRow key={purchase.id} href={`/purchases/${purchase.id}`}>
                        <td className={`${primaryCellClasses} font-medium whitespace-nowrap`}>
                          <Link href={`/purchases/${purchase.id}`} className={rowLinkClasses}>
                            {formatPurchaseReference(purchase.id)}
                          </Link>
                          <span className="block text-xs font-normal text-brand-brown">
                            {formatIsoDate(purchase.purchaseDate)}
                          </span>
                        </td>
                        <td className={`${desktopOnlyCellClasses} text-right tabular-nums`}>{purchase.itemCount}</td>
                        <td data-label="Total" className={`${numberCellClasses} font-medium`}>
                          {formatKobo(purchase.totalKobo)}
                        </td>
                        <td data-label="Paid" className={numberCellClasses}>
                          {formatKobo(purchase.amountPaidKobo)}
                        </td>
                        <td data-label="Due" className={amountDueCellClasses(purchase.amountDueKobo)}>
                          <span>
                            {purchase.amountDueKobo > 0 ? formatKobo(purchase.amountDueKobo) : "—"}
                            {purchase.creditKobo > 0 && (
                              <span className="block text-xs font-medium text-status-warning">
                                {formatKobo(purchase.creditKobo)} credit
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
      </div>
    </div>
  );
}
