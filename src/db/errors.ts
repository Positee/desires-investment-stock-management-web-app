import { DrizzleQueryError } from "drizzle-orm/errors";

const UNIQUE_VIOLATION = "SQLITE_CONSTRAINT_UNIQUE";

export function isUniqueViolation(error: unknown, constraint: string) {
  if (!(error instanceof DrizzleQueryError)) return false;
  const cause = error.cause as { code?: string; constraint?: string } | undefined;
  return cause?.code === UNIQUE_VIOLATION && cause.constraint === constraint;
}
