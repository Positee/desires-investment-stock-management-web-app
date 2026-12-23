import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import {
  cellClasses,
  headerCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/permissions";
import { requireSuperAdmin } from "@/lib/session";
import { formatStaffCode } from "@/lib/staff";
import { getStaffWithoutAccounts } from "../queries";
import { AccountStatusButton } from "./account-status-button";
import { NewAccountForm } from "./new-account-form";
import { getUserAccounts } from "./queries";

export const metadata: Metadata = { title: "User accounts" };

export const instant = false;

export default async function UserAccountsPage() {
  await requireSuperAdmin();
  const [accounts, staffWithoutAccounts] = await Promise.all([getUserAccounts(), getStaffWithoutAccounts()]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="User accounts" description="The accounts staff use to sign in." />

      <NewAccountForm staffWithoutAccounts={staffWithoutAccounts} />

      <section aria-labelledby="accounts-heading" className="flex flex-col gap-4">
        <h2 id="accounts-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
          Existing accounts
        </h2>
        <div className={tableWrapperClasses}>
          <table className={`${tableClasses} md:min-w-3xl`}>
            <thead className={tableHeadClasses}>
              <tr>
                <th scope="col" className={headerCellClasses}>Name</th>
                <th scope="col" className={headerCellClasses}>Username</th>
                <th scope="col" className={headerCellClasses}>Phone</th>
                <th scope="col" className={headerCellClasses}>Email</th>
                <th scope="col" className={headerCellClasses}>Role</th>
                <th scope="col" className={headerCellClasses}>Status</th>
                <th scope="col" className={headerCellClasses}>Access</th>
              </tr>
            </thead>
            <tbody className={tableBodyClasses}>
              {accounts.map((account) => {
                const isDisabled = Boolean(account.banned);
                return (
                  <tr key={account.id} className={tableRowClasses}>
                    <td className={`${primaryCellClasses} font-medium`}>
                      {account.name}
                      {account.staffId && (
                        <Link
                          href={`/staff/${account.staffId}/edit`}
                          className={`block w-fit text-xs font-normal text-brand-brown ${rowLinkClasses}`}
                        >
                          {formatStaffCode(account.staffId)}
                        </Link>
                      )}
                    </td>
                    <td data-label="Username" className={cellClasses}>
                      {account.displayUsername ?? account.username ?? "—"}
                    </td>
                    <td data-label="Phone" className={cellClasses}>{account.phone ?? "—"}</td>
                    <td data-label="Email" className={cellClasses}>{account.email}</td>
                    <td data-label="Role" className={cellClasses}>{ROLE_LABELS[account.role as Role]}</td>
                    <td data-label="Status" className={cellClasses}>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${isDisabled ? "bg-status-error/10 text-status-error" : "bg-status-success/10 text-status-success"}`}
                      >
                        {isDisabled ? "Disabled" : "Active"}
                      </span>
                    </td>
                    <td data-label="Access" className={cellClasses}>
                      {account.role === ROLES.staff ? (
                        <AccountStatusButton accountId={account.id} accountName={account.name} isDisabled={isDisabled} />
                      ) : (
                        <span className="text-brand-brown">Protected</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
