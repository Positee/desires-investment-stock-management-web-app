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
  entityId: number;
  changes: Record<string, unknown>;
};

export function recordAudit(tx: Transaction, { entityId, changes, ...entry }: AuditEntry) {
  tx.insert(auditLogs).values({
    ...entry,
    entityId: String(entityId),
    changes: JSON.stringify(changes),
    createdAt: Date.now(),
  }).run();
}
