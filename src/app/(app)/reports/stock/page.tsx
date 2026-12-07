import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Stock report" };

export const instant = false;

export default async function StockReportPage() {
  await requireSuperAdmin();

  return <PageHeader title="Stock report" description="Current stock levels and value across all products." />;
}
