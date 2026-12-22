import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { toInputJson } from "@/server/forms/to-input-json";
import { NAME_CHECKS_RESULTS_KEY, NAME_CHECKS_SEEN_KEY, type KeptNameChecks } from "./kept-name-checks-keys";

// Writes the name checks onto the draft's metadata. Only the two name-check keys change; every other key (carryOnly, seenKeys) stays.
// True only when the marks were written: a caller must not hold a person on a mark that is not there, or the next press would
// hold again, for ever. A failed write throws, and the caller treats that the same way.
export async function keepNameChecks(ctx: Ctx, draftId: string, kept: KeptNameChecks): Promise<boolean> {
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId }, select: { metadata: true } });
  if (!draft) return false;
  const metadata = {
    ...asJsonRecord(draft.metadata),
    [NAME_CHECKS_SEEN_KEY]: kept.seen,
    [NAME_CHECKS_RESULTS_KEY]: kept.results,
  };
  const written = await scoped.formDraft.updateMany({ where: { id: draftId }, data: { metadata: toInputJson(metadata) } });
  return written.count > 0;
}
