import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { SeenDraft } from "./drafts/claim-wizard-draft";
import { DraftClashError } from "./drafts/draft-clash-error";
import { readStartedBatch } from "./signing/read-started-batch";
import { setAsideBatch } from "./signing/set-aside-batch";
import { signingBatchId } from "./signing/signing-batch-id";
import { startGenerationBatch } from "./start-generation-batch";

const sendKeySchema = z.string().regex(/^[A-Za-z0-9-]{8,80}$/, "Reload the page and try again.");
const draftSchema = z.object({ id: z.string().min(1).max(64), seenAt: z.iso.datetime() });
const MAX_TURNS = 20;

// Starts the drafts of a batch from its page, but one page's (sendKey) only once: a second press, a refresh, a copy of the tab or a press after a lost answer gets the documents of the first, and so never a second
// envelope. draft: the saved draft it is started from, at the version the page has; it goes with the start, and a page that is behind it is refused (DraftClashError). Without one, other answers than the first was
// started with start anew only while nothing of the first was made.
export async function startPageBatch(ctx: Ctx, input: unknown, sendKey: string, draft?: SeenDraft) {
  const key = parseOrThrow(sendKeySchema, sendKey);
  const seen = draft && parseOrThrow(draftSchema, draft);
  for (let turn = 0; turn < MAX_TURNS; turn += 1) {
    const batchId = signingBatchId(ctx, turn === 0 ? key : key + "|" + turn);
    let there = await readStartedBatch(ctx, batchId, input);
    if (!there) {
      try {
        return await startGenerationBatch(ctx, input, { batchId, draft: seen });
      } catch (err) {
        // Another press was first: it has the batch by now, or has taken the draft for it.
        if ((err as { code?: string }).code !== "P2002" && !(err instanceof DraftClashError)) throw err;
        there = await readStartedBatch(ctx, batchId, input);
        if (!there) throw err;
      }
    }
    if (there.items) return { batchId, items: there.items };
    if (there.setAside) continue;
    // Whoever is behind the draft never takes away what another window started from it.
    if (seen) {
      const stands = await getScopedDb(ctx).generationWizardDraft.findFirst({ where: { id: seen.id, userId: ctx.userId ?? "" }, select: { updatedAt: true } });
      if (stands?.updatedAt.toISOString() !== new Date(seen.seenAt).toISOString()) throw new DraftClashError(stands ? "changed" : "gone");
    }
    if (!(await setAsideBatch(ctx, batchId))) break;
  }
  throw new ConflictError("These documents were already made, by an earlier press or in another tab. Look in Generated documents and E-signing before you make them again.");
}
