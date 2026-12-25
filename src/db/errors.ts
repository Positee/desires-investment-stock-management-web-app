import { DrizzleQueryError } from "drizzle-orm/errors";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

function violates(error: unknown, code: string, constraint: string) {
  if (!(error instanceof DrizzleQueryError)) return false;
  const cause = error.cause as { code?: string; constraint?: string } | undefined;
  return cause?.code === code && cause.constraint === constraint;
}

export function isUniqueViolation(error: unknown, constraint: string) {
  return violates(error, UNIQUE_VIOLATION, constraint);
}

export function isForeignKeyViolation(error: unknown, constraint: string) {
  return violates(error, FOREIGN_KEY_VIOLATION, constraint);
}
