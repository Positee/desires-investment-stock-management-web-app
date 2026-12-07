import "server-only";
import { and, asc, count, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, categories, customers, products, suppliers, user } from "@/db/schema";
import type { AuditEntityType, AuditNames, AuditReferences } from "@/lib/audit-entries";
import { businessDayEnd, businessDayStart } from "@/lib/dates";

export const AUDIT_PAGE_SIZE = 25;

type AuditPageFilters = {
  entityType: AuditEntityType | null;
  actorId: string | null;
  from: string | null;
  to: string | null;
  page: number;
};

export async function getAuditPage({ entityType, actorId, from, to, page }: AuditPageFilters) {
  const where = and(
    entityType ? eq(auditLogs.entityType, entityType) : undefined,
    actorId ? eq(auditLogs.actorId, actorId) : undefined,
    from ? gte(auditLogs.createdAt, businessDayStart(from)) : undefined,
    to ? lt(auditLogs.createdAt, businessDayEnd(to)) : undefined,
  );

  const [rows, [{ totalEntries }]] = await Promise.all([
    db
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
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(AUDIT_PAGE_SIZE)
      .offset((page - 1) * AUDIT_PAGE_SIZE),
    db.select({ totalEntries: count() }).from(auditLogs).where(where),
  ]);

  return { rows, totalEntries };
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
