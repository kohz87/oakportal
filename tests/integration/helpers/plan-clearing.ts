import type { Ctx } from "@/lib/ctx/types";
import { clearResult } from "@/lib/templates/clear/clear-result";
import type { RecordIds } from "@/lib/templates/clear/clear-types";
import { readClearFacts } from "@/server/templates/clear/read-clear-facts";

// What a clearing that keeps only these would move, as its page sends it.
export async function planClearing(ctx: Ctx, keep: Partial<RecordIds> = {}): Promise<RecordIds> {
  const { templates, sections } = clearResult(await readClearFacts(ctx), { templateIds: [], sectionIds: [], ...keep });
  return { templateIds: templates.go.map((one) => one.id), sectionIds: sections.go.map((one) => one.id) };
}
