import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatch } from "../start-generation-batch";
import { signingBatchId } from "./signing-batch-id";

const sendKeySchema = z.string().regex(/^[A-Za-z0-9-]{8,80}$/, "Reload the page and try again.");

// Starts the drafts of a batch that goes for signing, the same way as any batch, but one page's (sendKey) only once: a second press, a refresh or a copy of the tab makes no
// second batch, and so no second envelope.
export async function startSigningBatch(ctx: Ctx, input: unknown, sendKey: string) {
  const batchId = signingBatchId(ctx, parseOrThrow(sendKeySchema, sendKey));
  const isThere = async () => (await getScopedDb(ctx).documentGenerationBatch.count({ where: { id: batchId } })) > 0;
  const again = () => new ConflictError("These documents were already made for signing, by an earlier press or in another tab. Look in E-signing and Generated documents before you send them again.");
  if (await isThere()) throw again();
  try {
    return await startGenerationBatch(ctx, input, { batchId });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002" && (await isThere())) throw again();
    throw err;
  }
}
