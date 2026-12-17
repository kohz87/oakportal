import type { Ctx } from "@/lib/ctx/types";
import { buildOakDocItems } from "@/lib/templates/oak-doc/build-oak-doc-items";
import { buildOakDocListItems } from "@/lib/templates/oak-doc/build-oak-doc-list-items";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { CompanySnapshot } from "@/lib/templates/build-template-data-types";
import { loadOakDocPeople } from "./load-oak-doc-people";
import { loadPickedPeople } from "./people/load-picked-people";

export const SINGLE_PICK_TAGS = ["selectedContact", "selectedDirector", "selectedShareholder"] as const;

// The people a Word template's repeating sections and single pickers print for one company. Without picks (agents, engagement letters,
// batches made before people were picked) every section lists what it always has. With picks, a picked section lists the picked people
// and each single picker the file uses gets its one person, or null when none was chosen.
export async function loadOakDocItems(
  ctx: Ctx,
  input: { companyId: string; documentId: string; tags: readonly string[]; company: CompanySnapshot; picks: Readonly<Record<string, readonly string[]>> | null },
): Promise<{ items: Record<string, OakDocItem[]>; singles: Record<string, OakDocItem | null> }> {
  const people = await loadOakDocPeople(ctx, { companyId: input.companyId, documentId: input.documentId });
  const items = { ...buildOakDocItems(input.company), ...buildOakDocListItems(input.tags, people) };
  const singles: Record<string, OakDocItem | null> = {};
  if (!input.picks) return { items, singles };
  for (const [tag, keys] of Object.entries(input.picks)) {
    const rule = partyRule(tag);
    if (rule && !rule.single && input.tags.includes(tag)) items[tag] = await loadPickedPeople(ctx, { companyId: input.companyId, keys, rule });
  }
  for (const tag of SINGLE_PICK_TAGS) {
    const rule = partyRule(tag);
    if (!rule || !input.tags.some((used) => used.startsWith(tag + "."))) continue;
    const [picked] = await loadPickedPeople(ctx, { companyId: input.companyId, keys: (input.picks[tag] ?? []).slice(0, 1), rule });
    singles[tag] = picked ?? null;
  }
  return { items, singles };
}
