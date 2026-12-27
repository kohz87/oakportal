import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { findUnsureSigners } from "@/server/esigning/anchors/find-unsure-signers";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import type { WizardSignatureBlock } from "../_lib/signature-block-fields";

// The signature blocks that wait for a person to say who signs, as the wizard shows them: those without a box, and those whose signer from before may be somebody else (again).
export async function loadSignatureBlocks(ctx: Ctx, envelopeId: string): Promise<WizardSignatureBlock[]> {
  const open = await listUnassignedBlocks(ctx, envelopeId);
  const again = await findUnsureSigners(getScopedDb(ctx), envelopeId);
  return [...open.map((block) => ({ block, more: {} })), ...again.map(({ block }) => ({ block, more: { again: true as const } }))].map(({ block: { key, documentId, who, personKey, page, boxes }, more }) => ({
    ...more,
    key,
    documentId,
    who,
    personKey,
    page,
    lines: boxes.map((box) => ({ kind: box.type, label: box.label, page: box.pageNumber, rect: { x: box.xPercent, y: box.yPercent, width: box.widthPercent, height: box.heightPercent } })),
  }));
}
