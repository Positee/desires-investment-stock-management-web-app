import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { CustomerForm } from "../../customer-form";
import { getCustomer } from "../../queries";

export const metadata: Metadata = { title: "Edit customer" };

export const instant = false;

export default async function EditCustomerPage({ params }: PageProps<"/customers/[id]/edit">) {
  const currentUser = await getCurrentUser();
  const customerId = Number((await params).id);
  if (!Number.isSafeInteger(customerId) || customerId < 1) notFound();

  const customer = await getCustomer(customerId);
  if (!customer) notFound();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={`Edit ${customer.name}`} description="Changes are recorded in the audit log." />
      <CustomerForm
        customerId={customerId}
        cancelHref={`/customers/${customerId}`}
        canSetCreditLimit={currentUser.role === ROLES.superAdmin}
        initialValues={{
          name: customer.name,
          phone: customer.phone ?? "",
          additionalPhones: customer.additionalPhones.map((phone) => ({ key: phone, phone })),
          email: customer.email ?? "",
          customerType: customer.customerType,
          address: customer.address ?? "",
          notes: customer.notes ?? "",
          creditLimit: customer.creditLimitKobo === null ? "" : (customer.creditLimitKobo / 100).toFixed(2),
        }}
      />
    </div>
  );
}
