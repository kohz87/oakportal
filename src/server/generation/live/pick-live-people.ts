import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { personKeySchema, personListSchema } from "@/lib/templates/sections/oak-node-schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { documentRefSchema } from "../schemas";
import { loadLivePeople } from "./load-live-people";
import { openLiveDraft } from "./open-live-draft";

const inputSchema = documentRefSchema.extend({ list: personListSchema, person: personKeySchema });

// One person to add to a list of a live draft, as the document will keep them: a row for each of their shareholdings, ID numbers masked. Nothing
// is saved; the page writes out their copies, and the save reads the same person again.
export async function pickLivePeople(ctx: Ctx, input: unknown): Promise<LivePerson[]> {
  const { documentId, list, person } = parseOrThrow(inputSchema, input);
  const { doc, live } = await openLiveDraft(ctx, documentId);
  if (!doc.companyId) throw new ConflictError("This document has no company to pick from. Reload the page.");
  return loadLivePeople(ctx, { companyId: doc.companyId, patterns: repeatedSections(live.state, list), detailsNeeded: live.state.emptyDetails !== undefined, keys: [person] });
}
