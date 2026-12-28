import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Plus, UserCog } from "lucide-react";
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
import { formatStaffCode, staffDepartmentLabel } from "@/lib/staff";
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
        description="Staff details, departments, loans, salaries and guarantors."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/reports/staff" variant="secondary">
              <FileText className="size-5" aria-hidden />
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
          description="Add the people who work here, with their department, guarantor and salary details."
          action={<ButtonLink href="/staff/new">Add staff</ButtonLink>}
        />
      ) : (
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-4xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Staff</th>
                <th scope="col" className={headerCellClasses}>Department</th>
                <th scope="col" className={headerCellClasses}>Contact</th>
                <th scope="col" className={headerCellClasses}>DOB</th>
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
                    <span className="block text-xs text-brand-brown">
                      {[formatStaffCode(person.id), person.username, person.qualification].filter(Boolean).join(" · ")}
                    </span>
                  </td>
                  <td data-label="Department" className={`${cellClasses} whitespace-nowrap`}>
                    {person.department ? (
                      <span className="inline-flex rounded-full bg-surface-cream px-2.5 py-1 text-xs font-medium text-brand-espresso">
                        {staffDepartmentLabel(person.department)}
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-status-warning/10 px-2.5 py-1 text-xs font-medium text-status-warning">
                        Not set
                      </span>
                    )}
                  </td>
                  <td data-label="Contact" className={cellClasses}>
                    <span className="block whitespace-nowrap">
                      {[person.phone, person.secondPhone].filter(Boolean).join(" · ")}
                    </span>
                    <span className="block max-w-64 text-xs text-brand-brown">{person.address}</span>
                  </td>
                  <td data-label="DOB" className={`${cellClasses} whitespace-nowrap text-xs text-brand-brown`}>
                    {person.dateOfBirth ? formatIsoDate(person.dateOfBirth) : "—"}
                  </td>
                  <td data-label="Guarantor" className={cellClasses}>
                    {person.guarantorName || person.guarantorPhone ? (
                      <>
                        <span className="block whitespace-nowrap">{person.guarantorName || "—"}</span>
                        {person.guarantorPhone && (
                          <span className="block text-xs text-brand-brown whitespace-nowrap">
                            {person.guarantorPhone}
                          </span>
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td
                    data-label="Loan"
                    className={`${numberCellClasses} ${person.loanKobo > 0 ? "font-medium text-brand-brown" : "text-brand-espresso/40"}`}
                  >
                    {person.loanKobo > 0 ? formatKobo(person.loanKobo) : "—"}
                  </td>
                  <td data-label="Salary" className={`${numberCellClasses} font-semibold`}>
                    {formatKobo(person.salaryKobo)}
                  </td>
                </LinkedRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
