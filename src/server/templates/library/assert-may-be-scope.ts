import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { scopeSignatureProblem } from "@/lib/templates/library/scope-signature-problem";
import { lockPartial } from "../lock-partial";

// A section that a service takes as its scope of work must be there, without a signature block (scope-signature-problem.ts). It is held until the caller's transaction ends, so a publish that
// puts one in at the same moment waits, and then sees the service.
export async function assertMayBeScope(tx: ScopedTx, workspaceId: string, sectionId: string): Promise<void> {
  await lockPartial(tx, workspaceId, sectionId);
  const section = await tx.templatePartial.findFirst({ where: { id: sectionId, deletedAt: null }, select: { name: true, displayName: true, category: true, contentJson: true } });
  if (!section) throw new NotFoundError("Scope of work not found.");
  if (isTiptapNode(section.contentJson) && scopeSignatureProblem(section.contentJson, { category: section.category, isUsed: true })) {
    throw new ValidationError("“" + (section.displayName ?? section.name) + "” has a signature block, which nobody could sign in a scope of work. Take the block out in Setup › Templates › Sections, or choose another scope.");
  }
}
