import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { requireSuperAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "User accounts" };

export const instant = false;

export default async function UserAccountsPage() {
  await requireSuperAdmin();

  return <PageHeader title="User accounts" description="The accounts staff use to sign in." />;
}
