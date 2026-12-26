import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { letterScopeProblem } from "./agreement/letter-scope-problem";
import { missingNoticeProblem } from "./missing-notice-problem";

// What the text of a made document says that nobody may send, each in words and once: a section that was missing when it was made, a scope of work that did not print or is not its agreement's. Somebody has to put
// it right in the text, or make the document again.
export async function textStops(ctx: Ctx, doc: Parameters<typeof letterScopeProblem>[1]): Promise<string[]> {
  const found = [await missingNoticeProblem(getScopedDb(ctx), doc), await letterScopeProblem(ctx, doc)];
  return found.filter((one) => one !== null);
}
