import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Staff records" };

export const instant = false;

export default async function StaffRecordsPage() {
  await requireSuperAdmin();

  return <PageHeader title="Staff records" description="Staff details, salaries and guarantors." />;
}
