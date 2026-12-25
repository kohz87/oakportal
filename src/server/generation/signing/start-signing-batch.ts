import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatch } from "../start-generation-batch";
import { readStartedBatch } from "./read-started-batch";
import { requireSendRights } from "./require-send-rights";
import { setAsideBatch } from "./set-aside-batch";
import { signingBatchId } from "./signing-batch-id";

const sendKeySchema = z.string().regex(/^[A-Za-z0-9-]{8,80}$/, "Reload the page and try again.");
const MAX_TURNS = 20;

// Starts the drafts of a batch whose envelopes can be made next (makeBatchEnvelope), the same way as any batch, but one page's (sendKey) only once: a second press, a refresh, a copy of the tab or a press
// after a lost answer gets the documents of the first, and so never a second envelope. With other answers than the first was started with, it starts anew only while
// nothing of the first was made.
export async function startSigningBatch(ctx: Ctx, input: unknown, sendKey: string) {
  const key = parseOrThrow(sendKeySchema, sendKey);
  await requireSendRights(ctx);
  for (let turn = 0; turn < MAX_TURNS; turn += 1) {
    const batchId = signingBatchId(ctx, turn === 0 ? key : key + "|" + turn);
    let there = await readStartedBatch(ctx, batchId, input);
    if (!there) {
      try {
        return await startGenerationBatch(ctx, input, { batchId });
      } catch (err) {
        if ((err as { code?: string }).code !== "P2002") throw err;
        // Another press was first.
        there = await readStartedBatch(ctx, batchId, input);
        if (!there) throw err;
      }
    }
    if (there.items) return { batchId, items: there.items };
    if (!there.setAside && !(await setAsideBatch(ctx, batchId))) break;
  }
  throw new ConflictError("These documents were already made, by an earlier press or in another tab. Look in Generated documents and E-signing before you make them again.");
}
