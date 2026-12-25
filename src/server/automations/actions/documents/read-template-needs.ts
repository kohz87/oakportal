import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { keysToGive } from "@/server/generation/keys-to-give";
import { listNeededKeys } from "@/server/generation/list-needed-keys";
import { findTemplatesAskingPeople } from "@/server/generation/person-answers/find-templates-asking-people";

export interface TemplateNeeds {
  id: string;
  name: string;
  // False when the template is gone, inactive or in the recycle bin.
  found: boolean;
  keys: string[];
  // True when the template asks for answers about each person, which an automation cannot give.
  asksPeople: boolean;
}

// For each template the step names: its name, the keys it needs filled, and whether it asks about people. evenOff also finds a template that
// is off, to check a step before the template is turned on. mapped: the keys the step gives a value for. Reads only.
export async function readTemplateNeeds(ctx: Ctx, templateIds: readonly string[], mapped: readonly string[], options: { evenOff?: boolean } = {}): Promise<TemplateNeeds[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { id: { in: [...templateIds] }, deletedAt: null, ...(options.evenOff ? {} : { isActive: true }) },
    select: { id: true, name: true },
  });
  const ids = rows.map((row) => row.id);
  const [asking, needed] = await Promise.all([findTemplatesAskingPeople(ctx, ids), listNeededKeys(ctx, ids)]);
  return templateIds.map((id) => {
    const row = rows.find((candidate) => candidate.id === id);
    if (!row) return { id, name: "", found: false, keys: [], asksPeople: false };
    const keys = needed.get(row.id);
    return { id, name: row.name, found: true, keys: keys ? keysToGive(keys, mapped) : [], asksPeople: asking.has(row.id) };
  });
}
