import "server-only";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { AuditAction, AuditEntityType } from "./audit-entries";

export { AUDIT_ACTIONS } from "./audit-entries";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

type AuditEntry = {
  actorId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: number | string;
  changes: Record<string, unknown>;
};

export async function recordAudit(tx: Transaction, { entityId, ...entry }: AuditEntry) {
  await tx.insert(auditLogs).values({ ...entry, entityId: String(entityId) });
}
