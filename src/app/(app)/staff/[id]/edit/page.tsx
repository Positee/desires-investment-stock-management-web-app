import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { formatNairaInput } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";
import { getStaffRecord } from "../../queries";
import { StaffForm } from "../../staff-form";

export const metadata: Metadata = { title: "Edit staff record" };

export const instant = false;

export default async function EditStaffPage({ params }: PageProps<"/staff/[id]/edit">) {
  await requireSuperAdmin();
  const staffId = Number((await params).id);
  if (!Number.isSafeInteger(staffId) || staffId < 1) notFound();

  const staff = await getStaffRecord(staffId);
  if (!staff) notFound();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={`Edit ${staff.name}`} description="Changes are recorded in the audit log." />
      <StaffForm
        staffId={staffId}
        initialValues={{
          name: staff.name,
          phone: staff.phone,
          secondPhone: staff.secondPhone ?? "",
          address: staff.address,
          qualification: staff.qualification ?? "",
          dateOfBirth: staff.dateOfBirth ?? "",
          guarantorName: staff.guarantorName ?? "",
          guarantorAddress: staff.guarantorAddress ?? "",
          guarantorPhone: staff.guarantorPhone ?? "",
          salary: formatNairaInput(staff.salaryKobo),
          department: staff.department ?? "",
          loan: staff.loanKobo > 0 ? formatNairaInput(staff.loanKobo) : "",
        }}
      />
    </div>
  );
}
