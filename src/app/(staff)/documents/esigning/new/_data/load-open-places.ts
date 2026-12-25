import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import type { OpenPlaces } from "../_lib/check-step";

// What somebody has to look at in the places to sign of a draft: signature blocks nobody signs, and signatures no block of the document gave a place, which were guessed.
export async function loadOpenPlaces(ctx: Ctx, envelopeId: string): Promise<OpenPlaces> {
  const guessed = await getScopedDb(ctx).esigningDocumentFieldDefinition.count({ where: { envelopeId, type: "SIGNATURE", anchorKey: null } });
  return { unsignedBlocks: (await listUnassignedBlocks(ctx, envelopeId)).length > 0, guessed: guessed > 0 };
}
