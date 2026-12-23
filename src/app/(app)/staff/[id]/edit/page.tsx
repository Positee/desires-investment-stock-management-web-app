import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";
import { getStaffRecord } from "../../queries";
import { StaffForm } from "../../staff-form";

export const metadata: Metadata = { title: "Edit staff record" };
export const instant = false;

export default async function EditStaffPage({ params }: PageProps<"/staff/[id]/edit">) {
  await requireSuperAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const staff = await getStaffRecord(id);
  if (!staff) notFound();
  return <div className="flex flex-col gap-8">
    <PageHeader title="Edit staff member" description={`Update the details for ${staff.name}.`} />
    <StaffForm staffId={staff.id} initialValues={{
      name: staff.name, phone1: staff.phone1, phone2: staff.phone2 ?? "", address: staff.address,
      qualification: staff.qualification ?? "", dateOfBirth: staff.dateOfBirth ?? "",
      guarantorName: staff.guarantorName ?? "", guarantorPhone: staff.guarantorPhone ?? "",
      salary: (staff.salaryKobo / 100).toFixed(2),
    }} />
  </div>;
}
