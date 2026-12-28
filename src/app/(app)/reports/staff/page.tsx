import type { Metadata } from "next";
import Form from "next/form";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  tableBodyClasses,
  tableFootClasses,
  tableFootRowClasses,
  tableHeadClasses,
  tableRowClasses,
} from "@/components/ui/table-styles";
import { TextField } from "@/components/ui/text-field";
import { businessToday } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";
import {
  formatMonth,
  formatStaffCode,
  parseMonth,
  STAFF_DEPARTMENT_LABELS,
  STAFF_DEPARTMENTS,
  staffDepartmentLabel,
} from "@/lib/staff";
import { getStaffRecords } from "../../staff/queries";
import { ReportPage } from "../report-page";

export const metadata: Metadata = { title: "Staff list report" };
export const instant = false;

export default async function StaffListReportPage({ searchParams }: PageProps<"/reports/staff">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const monthParam = typeof params.month === "string" ? params.month : undefined;
  const deptParam = typeof params.department === "string" ? params.department : undefined;
  const month = parseMonth(monthParam, businessToday().slice(0, 7));
  const department = STAFF_DEPARTMENTS.find((value) => value === deptParam) ?? null;
  const monthLabel = formatMonth(month);

  const everyone = await getStaffRecords();
  const staff = everyone
    .filter((person) => !department || person.department === department)
    .sort((a, b) => (a.department ?? "~").localeCompare(b.department ?? "~") || a.name.localeCompare(b.name));
  const totalSalary = staff.reduce((sum, person) => sum + person.salaryKobo, 0);
  const totalLoan = staff.reduce((sum, person) => sum + person.loanKobo, 0);
  const exportQuery: Record<string, string> = { month, ...(department && { department }) };
  const periodLabel = department
    ? `${monthLabel} · ${STAFF_DEPARTMENT_LABELS[department]} department`
    : monthLabel;

  return (
    <ReportPage
      kind="staff"
      title="Staff list report"
      description="Basic staff records with monthly salary and loans."
      periodLabel={periodLabel}
      exportQuery={exportQuery}
      isEmpty={staff.length === 0}
      filterControls={
        <Form
          action="/reports/staff"
          className="flex flex-wrap items-start gap-4 rounded-3xl border border-brand-espresso/10 bg-surface-white p-4 [--field-surface:var(--color-surface-white)] sm:p-5 print:hidden"
        >
          <TextField
            id="staff-report-month"
            name="month"
            type="month"
            label="Month"
            defaultValue={month}
            className="w-full sm:w-56"
          />
          <SelectField
            id="staff-report-department"
            name="department"
            label="Department"
            defaultValue={department ?? ""}
            className="w-full sm:w-56"
          >
            <option value="">All departments</option>
            {STAFF_DEPARTMENTS.map((value) => (
              <option key={value} value={value}>
                {STAFF_DEPARTMENT_LABELS[value]}
              </option>
            ))}
          </SelectField>
          <Button type="submit" variant="secondary" className="h-14">
            Show report
          </Button>
        </Form>
      }
      stats={[
        { label: "Staff", value: staff.length.toLocaleString("en-NG") },
        { label: "Monthly salary", value: formatKobo(totalSalary) },
        { label: "Loans owed", value: formatKobo(totalLoan) },
        { label: "Salary after loans", value: formatKobo(Math.max(totalSalary - totalLoan, 0)) },
      ]}
    >
      <thead className={tableHeadClasses}>
        <tr>
          <th scope="col" className={headerCellClasses}>Date</th>
          <th scope="col" className={headerCellClasses}>Code</th>
          <th scope="col" className={headerCellClasses}>Name</th>
          <th scope="col" className={headerCellClasses}>Department</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Loan</th>
          <th scope="col" className={`${headerCellClasses} text-right`}>Salary</th>
        </tr>
      </thead>
      <tbody className={tableBodyClasses}>
        {staff.map((person) => (
          <tr key={person.id} className={tableRowClasses}>
            <td data-label="Date" className={`${cellClasses} whitespace-nowrap`}>{monthLabel}</td>
            <td data-label="Code" className={`${cellClasses} whitespace-nowrap text-brand-brown`}>{formatStaffCode(person.id)}</td>
            <td className={`${primaryCellClasses} font-medium`}>{person.name}</td>
            <td data-label="Department" className={cellClasses}>{staffDepartmentLabel(person.department)}</td>
            <td data-label="Loan" className={numberCellClasses}>
              {person.loanKobo > 0 ? formatKobo(person.loanKobo) : "—"}
            </td>
            <td data-label="Salary" className={`${numberCellClasses} font-semibold`}>{formatKobo(person.salaryKobo)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className={tableFootClasses}>
        <tr className={`${tableFootRowClasses} font-semibold`}>
          <td className="px-4 py-3" colSpan={4}>Total</td>
          <td className={numberCellClasses}>{formatKobo(totalLoan)}</td>
          <td className={numberCellClasses}>{formatKobo(totalSalary)}</td>
        </tr>
      </tfoot>
    </ReportPage>
  );
}
