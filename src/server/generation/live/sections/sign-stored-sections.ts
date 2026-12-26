import type { Ctx } from "@/lib/ctx/types";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { liveSectionPiece } from "@/lib/live-doc/sections/live-section-piece";
import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import { sectionMac, type SignedSection } from "./signed-section";

// The sections somebody added to a stored document, signed for its editor: one that is taken out there, saved without, and put back by Undo can be saved again.
export function signStoredSections(ctx: Ctx, documentId: string, live: LiveDocument): SignedSection[] {
  return baseSectionIds(live.state).filter(isAddedSection).map((id) => {
    const json = JSON.stringify(liveSectionPiece(live, id));
    return { json, mac: sectionMac(ctx.workspaceId, documentId, json) };
  });
}
