import "server-only";
import { and, asc, count, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, categories, customers, products, suppliers, user } from "@/db/schema";
import type { AuditNames, AuditReferences } from "@/lib/audit-entries";
import { businessDayEnd, businessDayStart } from "@/lib/dates";
import { isReversedRange, type AuditFilters } from "./filters";

export const AUDIT_PAGE_SIZE = 25;
export const AUDIT_EXPORT_LIMIT = 10_000;

function auditConditions(filters: AuditFilters) {
  const { entityType, actorId, from, to } = filters;
  const hasUsableRange = !isReversedRange(filters);
  return and(
    entityType ? eq(auditLogs.entityType, entityType) : undefined,
    actorId ? eq(auditLogs.actorId, actorId) : undefined,
    from && hasUsableRange ? gte(auditLogs.createdAt, businessDayStart(from)) : undefined,
    to && hasUsableRange ? lt(auditLogs.createdAt, businessDayEnd(to)) : undefined,
  );
}

function selectAuditEntries(filters: AuditFilters) {
  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityId: auditLogs.entityId,
      changes: auditLogs.changes,
      createdAt: auditLogs.createdAt,
      actorName: user.name,
    })
    .from(auditLogs)
    .innerJoin(user, eq(auditLogs.actorId, user.id))
    .where(auditConditions(filters))
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id));
}

export async function getAuditPage(filters: AuditFilters, page: number) {
  const [rows, [{ totalEntries }]] = await Promise.all([
    selectAuditEntries(filters)
      .limit(AUDIT_PAGE_SIZE)
      .offset((page - 1) * AUDIT_PAGE_SIZE),
    db.select({ totalEntries: count() }).from(auditLogs).where(auditConditions(filters)),
  ]);

  return { rows, totalEntries };
}

export async function getAuditExport(filters: AuditFilters) {
  const rows = await selectAuditEntries(filters).limit(AUDIT_EXPORT_LIMIT + 1);
  return { rows: rows.slice(0, AUDIT_EXPORT_LIMIT), isTruncated: rows.length > AUDIT_EXPORT_LIMIT };
}

export function getAuditActors() {
  return db.select({ id: user.id, name: user.name }).from(user).orderBy(asc(user.name));
}

async function namesById(
  table: typeof products | typeof customers | typeof suppliers | typeof categories,
  ids: Set<number>,
) {
  if (ids.size === 0) return new Map<number, string>();
  const rows = await db
    .select({ id: table.id, name: table.name })
    .from(table)
    .where(inArray(table.id, [...ids]));
  return new Map(rows.map((row) => [row.id, row.name]));
}

export async function getAuditNames(references: AuditReferences): Promise<AuditNames> {
  const [productNames, customerNames, supplierNames, categoryNames] = await Promise.all([
    namesById(products, references.productIds),
    namesById(customers, references.customerIds),
    namesById(suppliers, references.supplierIds),
    namesById(categories, references.categoryIds),
  ]);
  return {
    products: productNames,
    customers: customerNames,
    suppliers: supplierNames,
    categories: categoryNames,
  };
}
