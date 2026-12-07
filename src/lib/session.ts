import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { ROLES } from "./permissions";

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }
  return session.user;
});

export async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (user.role !== ROLES.superAdmin) {
    redirect("/");
  }
  return user;
}
