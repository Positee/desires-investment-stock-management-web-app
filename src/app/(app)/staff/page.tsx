import type { Metadata } from "next";
import Link from "next/link";
import { Plus, UserCog } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkedRow } from "@/components/ui/linked-row";
import { PageHeader } from "@/components/ui/page-header";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";
import { formatStaffCode, formatStaffDepartment } from "@/lib/staff";
import { getStaffRecords } from "./queries";

export const metadata: Metadata = { title: "Staff records" };

export const instant = false;

export default async function StaffRecordsPage() {
  await requireSuperAdmin();
  const staff = await getStaffRecords();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Staff records"
        description="Staff details, salaries and guarantors."
        actions={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/reports/staff" variant="secondary">
              Staff list report
            </ButtonLink>
            <ButtonLink href="/staff/new">
              <Plus className="size-5" aria-hidden />
              Add staff
            </ButtonLink>
          </div>
        }
      />

      {staff.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title="No staff records yet"
          description="Add the people who work here, with their guarantor and salary details."
          action={<ButtonLink href="/staff/new">Add staff</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-5xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Name</th>
                <th scope="col" className={headerCellClasses}>Department</th>
                <th scope="col" className={headerCellClasses}>Phone</th>
                <th scope="col" className={headerCellClasses}>Username</th>
                <th scope="col" className={headerCellClasses}>Address</th>
                <th scope="col" className={headerCellClasses}>Qualification</th>
                <th scope="col" className={headerCellClasses}>Date of birth</th>
                <th scope="col" className={headerCellClasses}>Guarantor</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Loan</th>
                <th scope="col" className={`${headerCellClasses} text-right`}>Salary</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {staff.map((person) => (
                <LinkedRow key={person.id} href={`/staff/${person.id}/edit`}>
                  <td className={primaryCellClasses}>
                    <Link href={`/staff/${person.id}/edit`} className={`font-medium ${rowLinkClasses}`}>
                      {person.name}
                    </Link>
                    <span className="block text-xs text-brand-brown">{formatStaffCode(person.id)}</span>
                  </td>
                  <td data-label="Department" className={cellClasses}>{formatStaffDepartment(person.department)}</td>
                  <td data-label="Phone" className={cellClasses}>
                    {[person.phone, person.secondPhone].filter(Boolean).join(", ")}
                  </td>
                  <td data-label="Username" className={cellClasses}>{person.username ?? "No account"}</td>
                  <td data-label="Address" className={cellClasses}>{person.address}</td>
                  <td data-label="Qualification" className={cellClasses}>{person.qualification ?? "—"}</td>
                  <td data-label="Date of birth" className={`${cellClasses} whitespace-nowrap`}>
                    {person.dateOfBirth ? formatIsoDate(person.dateOfBirth) : "—"}
                  </td>
                  <td data-label="Guarantor" className={cellClasses}>
                    {[person.guarantorName, person.guarantorPhone].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td data-label="Loan" className={numberCellClasses}>
                    {person.loanKobo > 0 ? formatKobo(person.loanKobo) : "—"}
                  </td>
                  <td data-label="Salary" className={numberCellClasses}>{formatKobo(person.salaryKobo)}</td>
                </LinkedRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
