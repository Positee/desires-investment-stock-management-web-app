import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/session";
import { supplierLogoUrl } from "@/lib/suppliers";
import { getActiveProductNames, getPackageTypes } from "../../../products/queries";
import { getSupplier, getSupplierContacts, getSupplierOfferedProducts } from "../../queries";
import { SupplierForm } from "../../supplier-form";

export const metadata: Metadata = { title: "Edit supplier" };

export const instant = false;

export default async function EditSupplierPage({ params }: PageProps<"/suppliers/[id]/edit">) {
  await getCurrentUser();
  const supplierId = Number((await params).id);
  if (!Number.isSafeInteger(supplierId) || supplierId < 1) notFound();

  const [supplier, contacts, offeredProducts, activeProducts, packageTypes] = await Promise.all([
    getSupplier(supplierId),
    getSupplierContacts(supplierId),
    getSupplierOfferedProducts(supplierId),
    getActiveProductNames(),
    getPackageTypes(),
  ]);
  if (!supplier) notFound();

  const activeProductIds = new Set(activeProducts.map((product) => product.id));
  const products = [
    ...activeProducts,
    ...offeredProducts.filter((product) => !activeProductIds.has(product.id)).map(({ id, name }) => ({ id, name })),
  ].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={`Edit ${supplier.name}`} description="Changes are recorded in the audit log." />
      <SupplierForm
        supplierId={supplierId}
        cancelHref={`/suppliers/${supplierId}`}
        products={products}
        packageTypes={packageTypes}
        currentLogoUrl={supplier.logoUpdatedAt && supplierLogoUrl(supplierId, supplier.logoUpdatedAt)}
        initialValues={{
          name: supplier.name,
          description: supplier.description ?? "",
          phone: supplier.phone ?? "",
          email: supplier.email ?? "",
          address: supplier.address ?? "",
          notes: supplier.notes ?? "",
          contacts: contacts.map((contact) => ({
            key: `contact-${contact.id}`,
            name: contact.name,
            phone: contact.phone ?? "",
            email: contact.email ?? "",
          })),
          productIds: offeredProducts.map((product) => product.id),
        }}
      />
    </div>
  );
}
