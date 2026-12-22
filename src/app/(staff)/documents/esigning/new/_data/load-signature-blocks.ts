import type { Ctx } from "@/lib/ctx/types";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import type { WizardSignatureBlock } from "../_lib/signature-block-fields";

// The signature blocks that wait for a signer, as the wizard shows them.
export async function loadSignatureBlocks(ctx: Ctx, envelopeId: string): Promise<WizardSignatureBlock[]> {
  const blocks = await listUnassignedBlocks(ctx, envelopeId);
  return blocks.map(({ key, documentId, who, page, boxes }) => ({
    key,
    documentId,
    who,
    page,
    lines: boxes.map((box) => ({ kind: box.type, label: box.label, page: box.pageNumber, rect: { x: box.xPercent, y: box.yPercent, width: box.widthPercent, height: box.heightPercent } })),
  }));
}
