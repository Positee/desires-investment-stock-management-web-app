"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, USERNAME_PATTERN } from "@/lib/auth";
import { ROLES } from "@/lib/permissions";
import { requireSuperAdmin } from "@/lib/session";
import { z } from "zod";

const staffAccountInput = z.object({
  name: z.string().trim().min(1).max(120),
  username: z.string().trim().min(3).max(30).regex(USERNAME_PATTERN),
  password: z.string().min(8).max(128),
});

export async function createStaffAccount(formData: FormData) {
  await requireSuperAdmin();
  const parsed = staffAccountInput.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) redirect("/staff/accounts?error=invalid");

  const username = parsed.data.username.toLowerCase();
  try {
    await auth.api.createUser({
      headers: await headers(),
      body: {
        name: parsed.data.name,
        email: `${username}@staff.desires.local`,
        password: parsed.data.password,
        role: ROLES.staff,
        data: { username, displayUsername: parsed.data.username },
      },
    });
  } catch {
    redirect("/staff/accounts?error=exists");
  }

  revalidatePath("/staff/accounts");
  redirect("/staff/accounts?created=1");
}

export async function setStaffAccountStatus(formData: FormData) {
  const currentUser = await requireSuperAdmin();
  const userId = z.string().min(1).safeParse(formData.get("userId"));
  const nextStatus = z.enum(["disable", "enable"]).safeParse(formData.get("nextStatus"));
  if (!userId.success || !nextStatus.success || userId.data === currentUser.id) {
    redirect("/staff/accounts?error=invalid");
  }

  try {
    if (nextStatus.data === "disable") {
      await auth.api.banUser({ headers: await headers(), body: { userId: userId.data, banReason: "Account disabled by an administrator." } });
    } else {
      await auth.api.unbanUser({ headers: await headers(), body: { userId: userId.data } });
    }
  } catch {
    redirect("/staff/accounts?error=update");
  }

  revalidatePath("/staff/accounts");
  redirect("/staff/accounts?updated=1");
}
