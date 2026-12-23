import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";

// The id of the batch one page sends for signing. The same page sent twice (a double press, a refresh, a copy of the tab) asks for the same batch, which the database
// makes once. Another person's page never gets the same one.
export function signingBatchId(ctx: Ctx, sendKey: string): string {
  return "s" + createHash("sha256").update(["batch", ctx.workspaceId, ctx.userId, sendKey].join("|")).digest("hex").slice(0, 24);
}
