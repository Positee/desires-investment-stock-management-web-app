import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";
import { StaffForm } from "../staff-form";

export const metadata: Metadata = { title: "Add staff" };
export const instant = false;

export default async function NewStaffPage() {
  await requireSuperAdmin();
  return <div className="flex flex-col gap-8">
    <PageHeader title="Add staff member" description="Create a staff record with contact, guarantor and salary details." />
    <StaffForm />
  </div>;
}
