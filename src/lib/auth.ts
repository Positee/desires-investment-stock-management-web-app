import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, username } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ac, roles, ROLES } from "./permissions";

export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/;

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false, input: false, returned: false },
    },
  },
  plugins: [
    username({
      usernameValidator: (value) => USERNAME_PATTERN.test(value),
    }),
    admin({
      ac,
      roles,
      defaultRole: ROLES.staff,
      adminRoles: [ROLES.superAdmin],
    }),
    nextCookies(),
  ],
});
