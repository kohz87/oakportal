import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { requirePermission } from "@/lib/permissions/require-permission";
import { personKeySchema, personListSchema } from "@/lib/templates/sections/oak-node-schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertDraftDocument } from "../assert-draft-document";
import { loadLiveDocument } from "../load-live-document";
import { documentRefSchema } from "../schemas";
import { checkLivePicks } from "./check-live-picks";
import { loadLivePeople } from "./load-live-people";
import { readStoredLive } from "./read-stored-live";

const inputSchema = documentRefSchema.extend({ list: personListSchema, person: personKeySchema });

// One person to add to a list of a live draft, as the document will keep them: a row for each of their shareholdings, ID numbers masked. Nothing
// is saved; the page writes out their copies, and the save reads the same person again.
export async function pickLivePeople(ctx: Ctx, input: unknown): Promise<LivePerson[]> {
  const { documentId, list, person } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  assertDraftDocument(doc);
  const live = readStoredLive(doc);
  if (!live || !doc.companyId) throw new ConflictError("This document has no company to pick from. Reload the page.");
  await checkLivePicks(ctx, { companyId: doc.companyId, state: live.state, list, keys: [person] });
  return loadLivePeople(ctx, { companyId: doc.companyId, state: live.state, list, keys: [person] });
}
