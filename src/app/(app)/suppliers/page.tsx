import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Suppliers" };

export const instant = false;

export default function SuppliersPage() {
  return <PageHeader title="Suppliers" description="Supplier details, representatives and balances." />;
}
