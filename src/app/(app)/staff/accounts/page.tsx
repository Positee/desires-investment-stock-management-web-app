import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { TextField } from "@/components/ui/text-field";
import { db } from "@/db";
import { user } from "@/db/schema";
import { ROLE_LABELS, ROLES } from "@/lib/permissions";
import { requireSuperAdmin } from "@/lib/session";
import { createStaffAccount, setStaffAccountStatus } from "./actions";

export const metadata: Metadata = { title: "User accounts" };
export const instant = false;

type UserAccountsPageProps = { searchParams: Promise<{ created?: string; updated?: string; error?: string }> };

export default async function UserAccountsPage({ searchParams }: UserAccountsPageProps) {
  await requireSuperAdmin();
  const [accounts, params] = await Promise.all([
    db.select({ id: user.id, name: user.name, username: user.username, role: user.role, banned: user.banned, createdAt: user.createdAt }).from(user).orderBy(desc(user.createdAt)),
    searchParams,
  ]);

  return <div className="flex flex-col gap-8">
    <PageHeader title="User accounts" description="Create staff sign-ins and disable accounts when access should end." />

    {params.created && <p role="status" className="rounded-xl bg-status-success/10 px-4 py-3 text-sm text-status-success">Staff account created. Give the staff member their username and password securely.</p>}
    {params.updated && <p role="status" className="rounded-xl bg-status-success/10 px-4 py-3 text-sm text-status-success">Account status updated.</p>}
    {params.error && <p role="alert" className="rounded-xl bg-status-error/10 px-4 py-3 text-sm text-status-error">{params.error === "exists" ? "That username is already in use. Try another username." : params.error === "update" ? "The account status could not be updated. Refresh and try again." : "Check the name, username (3–30 letters or numbers), and password (at least 8 characters)."}</p>}

    <section className="max-w-3xl rounded-2xl border border-brand-espresso/10 bg-surface-white p-6">
      <h2 className="font-heading text-xl font-semibold text-brand-espresso">Add staff account</h2>
      <p className="mt-1 text-sm text-brand-brown">Staff can sign in with the username and password you set here.</p>
      <form action={createStaffAccount} className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextField id="staff-account-name" name="name" label="Staff name" autoComplete="name" required maxLength={120} />
        <TextField id="staff-account-username" name="username" label="Username" autoComplete="off" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.-]+" hint="Letters, numbers, dots, underscores, and hyphens." />
        <TextField id="staff-account-password" name="password" label="Temporary password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="sm:col-span-2" />
        <div className="sm:col-span-2"><Button type="submit">Create staff account</Button></div>
      </form>
    </section>

    <section>
      <h2 className="mb-3 font-heading text-xl font-semibold text-brand-espresso">Existing accounts</h2>
      {accounts.length === 0 ? <p className="rounded-2xl border border-dashed border-brand-espresso/20 p-8 text-center text-brand-brown">No user accounts have been created yet.</p> : (
        <div className="overflow-x-auto rounded-2xl border border-brand-espresso/10 bg-surface-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-brand-espresso/5 text-xs uppercase tracking-wide text-brand-brown"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Username</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr></thead>
            <tbody className="divide-y divide-brand-espresso/10">
              {accounts.map((account) => {
                const isAdmin = account.role === ROLES.superAdmin;
                const isDisabled = Boolean(account.banned);
                return <tr key={account.id}>
                  <td className="px-4 py-3 font-medium text-brand-espresso">{account.name}</td>
                  <td className="px-4 py-3 text-brand-brown">{account.username ?? "—"}</td>
                  <td className="px-4 py-3 text-brand-brown">{ROLE_LABELS[isAdmin ? ROLES.superAdmin : ROLES.staff]}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${isDisabled ? "bg-status-error/10 text-status-error" : "bg-status-success/10 text-status-success"}`}>{isDisabled ? "Disabled" : "Active"}</span></td>
                  <td className="px-4 py-3">{!isAdmin && <form action={setStaffAccountStatus}><input type="hidden" name="userId" value={account.id} /><input type="hidden" name="nextStatus" value={isDisabled ? "enable" : "disable"} /><Button type="submit" variant="secondary" className="h-9 px-3">{isDisabled ? "Enable" : "Disable"}</Button></form>}{isAdmin && <span className="text-xs text-brand-brown">Protected</span>}</td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  </div>;
}
