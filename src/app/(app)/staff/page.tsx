import type { Metadata } from "next";
import Link from "next/link";
import { Plus, UsersRound } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { cellClasses, headerCellClasses, numberCellClasses, tableBodyClasses, tableHeadClasses, tableWrapperClasses } from "@/components/ui/table-styles";
import { formatKobo } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";
import { getStaffRecords } from "./queries";

export const metadata: Metadata = { title: "Staff records" };
export const instant = false;

export default async function StaffRecordsPage() {
  await requireSuperAdmin();
  const staff = await getStaffRecords();
  return <div className="flex flex-col gap-8">
    <PageHeader title="Staff records" description="Contact, qualification, guarantor and salary details for your staff." actions={
      <ButtonLink href="/staff/new"><Plus className="size-5" aria-hidden />Add staff</ButtonLink>
    } />
    {staff.length === 0 ? <EmptyState icon={UsersRound} title="No staff records yet" description="Add staff details to start building your staff register." action={<ButtonLink href="/staff/new"><Plus className="size-5" aria-hidden />Add the first staff member</ButtonLink>} /> : (
      <div className={tableWrapperClasses}>
        <table className="w-full min-w-7xl text-left text-sm">
          <thead className={tableHeadClasses}><tr>
            {["#", "Staff-code", "Name", "Phone 1", "Phone 2", "Address", "Qualification", "Date of birth", "Guarantor", "Phone", "Salary", ""].map((label, index) => <th key={`${label}-${index}`} scope="col" className={headerCellClasses}>{label}</th>)}
          </tr></thead>
          <tbody className={tableBodyClasses}>{staff.map((person, index) => (
            <tr key={person.id}>
              <td className={numberCellClasses}>{index + 1}</td>
              <td className={`${cellClasses} whitespace-nowrap font-medium`}>STF-{String(person.id).padStart(4, "0")}</td>
              <td className={`${cellClasses} whitespace-nowrap font-medium`}>{person.name}</td>
              <td className={`${cellClasses} whitespace-nowrap`}>{person.phone1}</td>
              <td className={`${cellClasses} whitespace-nowrap`}>{person.phone2 || "—"}</td>
              <td className={`${cellClasses} min-w-48`}>{person.address}</td>
              <td className={`${cellClasses} whitespace-nowrap`}>{person.qualification || "—"}</td>
              <td className={`${cellClasses} whitespace-nowrap`}>{person.dateOfBirth || "—"}</td>
              <td className={`${cellClasses} whitespace-nowrap`}>{person.guarantorName || "—"}</td>
              <td className={`${cellClasses} whitespace-nowrap`}>{person.guarantorPhone || "—"}</td>
              <td className={`${numberCellClasses} whitespace-nowrap font-medium`}>{formatKobo(person.salaryKobo)}</td>
              <td className={cellClasses}><Link href={`/staff/${person.id}/edit`} className="rounded-md font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange">Edit</Link></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    )}
  </div>;
}
