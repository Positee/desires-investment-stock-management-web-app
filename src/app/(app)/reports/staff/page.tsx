import type { Metadata } from "next";
import { AutoSubmitForm } from "@/components/ui/auto-submit-form";
import { SelectField } from "@/components/ui/select-field";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableHeadClasses,
  tableRowClasses,
} from "@/components/ui/table-styles";
import { businessToday, formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";
import {
  formatStaffCode,
  formatStaffDepartment,
  readStaffDepartment,
  STAFF_DEPARTMENT_LABELS,
  STAFF_DEPARTMENTS,
} from "@/lib/staff";
import { getStaffReport } from "../../staff/queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Staff list" };

export const instant = false;

export default async function StaffReportPage({ searchParams }: PageProps<"/reports/staff">) {
  await requireSuperAdmin();
  const department = readStaffDepartment((await searchParams).department);
  const { rows, summary } = await getStaffReport(department);
  const today = formatIsoDate(businessToday());

  return (
    <ReportPage
      kind="staff"
      title="Staff list"
      description={`${department ? `${STAFF_DEPARTMENT_LABELS[department]} department. ` : ""}Current monthly salary and loan owed.`}
      exportQuery={department ? { department } : undefined}
      filters={
        <AutoSubmitForm action="/reports/staff" className="print:hidden">
          <SelectField
            key={department}
            id="staff-report-department"
            name="department"
            label="Department"
            defaultValue={department ?? ""}
            className="sm:w-64"
          >
            <option value="">All departments</option>
            {STAFF_DEPARTMENTS.map((value) => (
              <option key={value} value={value}>
                {STAFF_DEPARTMENT_LABELS[value]}
              </option>
            ))}
          </SelectField>
        </AutoSubmitForm>
      }
      isEmpty={rows.length === 0}
      stats={[
        { label: "Staff", value: rows.length.toLocaleString("en-NG") },
        { label: "Monthly salaries", value: formatKobo(summary.salaryKobo) },
        { label: "Loans owed", value: formatKobo(summary.loanKobo) },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Date</th>
          <th scope="col" className={headerCellClasses}>Name</th>
          <th scope="col" className={headerCellClasses}>Department</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Loan</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Monthly salary</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {rows.map((row) => (
          <tr key={row.id} className={tableRowClasses}>
            <td data-label="Date" className={`${cellClasses} whitespace-nowrap`}>{today}</td>
            <td className={`${primaryCellClasses} font-medium max-md:order-first`}>
              {row.name}
              <span className="block text-xs font-normal text-brand-brown">{formatStaffCode(row.id)}</span>
            </td>
            <td data-label="Department" className={cellClasses}>{formatStaffDepartment(row.department)}</td>
            <td data-label="Loan" className={numberCellClasses}>{formatKobo(row.loanKobo)}</td>
            <td data-label="Monthly salary" className={numberCellClasses}>{formatKobo(row.salaryKobo)}</td>
          </tr>
        ))}
      </tbody>
    </ReportPage>
  );
}
