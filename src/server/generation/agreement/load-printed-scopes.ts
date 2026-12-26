import type { Ctx } from "@/lib/ctx/types";
import { loadScopeWordings, type ScopeItem } from "./load-scope-wordings";

// The words each service of an agreement prints as its scope of work, by item: its copy, or the Word file its copy stands for. "" for one that cannot print.
export async function loadPrintedScopes(ctx: Ctx, items: readonly ScopeItem[]): Promise<(itemId: string) => string> {
  const wordings = await loadScopeWordings(ctx, items);
  return (itemId) => {
    const wording = wordings.get(itemId);
    return wording && "content" in wording ? wording.content : "";
  };
}
