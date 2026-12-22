import type { Ctx } from "@/lib/ctx/types";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import type { PartyRule } from "@/lib/templates/party/party-types";
import { readPickedPeople } from "./read-picked-people";
import { stalePickError } from "./stale-pick-error";

// The picked people as items (readPickedPeople), for a caller that needs every one of them: somebody the company no longer lists throws, by name.
export async function loadPickedPeople(ctx: Ctx, input: { companyId: string; keys: readonly string[]; rule: PartyRule; since?: Date }): Promise<OakDocItem[]> {
  const { items, gone } = await readPickedPeople(ctx, input);
  if (gone.length > 0) throw await stalePickError(ctx, { companyId: input.companyId, key: gone[0]! });
  return items;
}
