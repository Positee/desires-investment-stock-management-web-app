import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Sales report" };

export const instant = false;

export default async function SalesReportPage() {
  await requireSuperAdmin();

  return <PageHeader title="Sales report" description="Sales by date range, ready to view or download." />;
}
