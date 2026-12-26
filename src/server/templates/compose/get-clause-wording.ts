import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readLetter } from "@/lib/templates/letter/read-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { repairSections } from "../convert-word/repair-sections";

// The published wording of a section of the library by its reference name, for a template that takes its own copy.
export async function getClauseWording(ctx: Ctx, name: string): Promise<TiptapNode> {
  await requirePermission(ctx, "templates", "update");
  await requirePermission(ctx, "partials", "read");
  const db = getScopedDb(ctx);
  const stored = await db.templatePartial.findFirst({ where: { name, deletedAt: null }, select: { id: true, contentJson: true } });
  const [row] = await repairSections(db, stored ? [stored] : []);
  if (!row) throw new NotFoundError("This section can't be found in the library any more.");
  if (!isTiptapNode(row.contentJson) || (row.contentJson.content ?? []).every(isBlankBlock)) throw new ValidationError("This section has no text to copy.");
  return readLetter(row.contentJson);
}
