import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { DEFAULT_CUSTOMER_TYPE } from "@/lib/customers";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Add customer" };

export const instant = false;

export default async function NewCustomerPage() {
  const currentUser = await getCurrentUser();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Add customer" description="Name and phone number are required. The rest can wait." />
      <CustomerForm
        cancelHref="/customers"
        canSetCreditLimit={currentUser.role === ROLES.superAdmin}
        initialValues={{
          name: "",
          phone: "",
          additionalPhones: [],
          email: "",
          customerType: DEFAULT_CUSTOMER_TYPE,
          address: "",
          notes: "",
          creditLimit: "",
        }}
      />
    </div>
  );
}
