import { AUDIT_ENTITY_TYPES, type AuditEntityType } from "@/lib/audit-entries";
import { parseIsoDate } from "@/lib/dates";

export type AuditFilters = {
  entityType: AuditEntityType | null;
  actorId: string | null;
  from: string | null;
  to: string | null;
};

function readParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export function readAuditFilters(
  params: Record<string, string | string[] | undefined>,
  actors: { id: string }[],
): AuditFilters {
  const area = readParam(params.area);
  const person = readParam(params.person);
  return {
    entityType: AUDIT_ENTITY_TYPES.find((type) => type === area) ?? null,
    actorId: actors.some((actor) => actor.id === person) ? person : null,
    from: parseIsoDate(readParam(params.from)),
    to: parseIsoDate(readParam(params.to)),
  };
}

export function isReversedRange({ from, to }: AuditFilters) {
  return Boolean(from && to && from > to);
}

export function auditFilterQuery({ entityType, actorId, from, to }: AuditFilters) {
  return {
    ...(entityType && { area: entityType }),
    ...(actorId && { person: actorId }),
    ...(from && { from }),
    ...(to && { to }),
  };
}
