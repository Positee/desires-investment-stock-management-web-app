import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/permissions";
import { AppShell } from "./app-shell";

export const instant = false;

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1">
      <Suspense
        fallback={
          <p className="flex flex-1 items-center justify-center text-brand-brown">
            Loading…
          </p>
        }
      >
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </Suspense>
    </div>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const role = user.role as Role;

  return (
    <AppShell
      userName={user.name}
      userEmail={user.email}
      roleLabel={ROLE_LABELS[role]}
      isSuperAdmin={role === ROLES.superAdmin}
    >
      {children}
    </AppShell>
  );
}
