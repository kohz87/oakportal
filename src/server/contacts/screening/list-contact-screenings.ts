import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getContactSchema } from "../schemas";

// Every screening result of one contact, the newest check first, with the names of who recorded it and who decided on it.
export async function listContactScreenings(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "read");
  const { contactId } = parseOrThrow(getContactSchema, input);
  const rows = await getScopedDb(ctx).contactScreening.findMany({ where: { contactId }, orderBy: [{ checkedOn: "desc" }, { createdAt: "desc" }] });
  const names = await loadUserNames(ctx, rows.flatMap(({ createdById, decidedById }) => (decidedById ? [createdById, decidedById] : [createdById])));
  return rows.map(({ id, outcome, checkedOn, createdAt, note, decision, decisionNote, createdById, decidedById }) => ({
    id,
    outcome,
    checkedOn: checkedOn.toISOString().slice(0, 10),
    createdAt: createdAt.toISOString(),
    note,
    decision,
    decisionNote,
    createdBy: names.get(createdById) ?? null,
    decidedBy: decidedById ? (names.get(decidedById) ?? null) : null,
  }));
}

export type ContactScreeningView = Awaited<ReturnType<typeof listContactScreenings>>[number];
