import type { Ctx } from "@/lib/ctx/types";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { documentTemplate } from "./resolutions/document-template";
import { loadBatchTemplates } from "./sections/load-batch-templates";

// Why no document could be made from these templates as they are now, in the words starting one would be refused with: a section or a standard resolution that is missing. mapped: the keys a value
// is given for; with the text of the resolutions given, the template's own do not count. Reads only.
export async function listTemplateProblems(ctx: Ctx, templateIds: readonly string[], mapped: readonly string[]): Promise<string[]> {
  const { templates, partials } = await loadBatchTemplates(ctx, templateIds.map((id) => ({ id, version: null })));
  const master: Record<string, string> = mapped.includes(RESOLUTIONS_TEXT_KEY) ? { [RESOLUTIONS_TEXT_KEY]: "## A\nA" } : {};
  const problems: string[] = [];
  for (const template of templates) await documentTemplate(ctx, { template, master, preset: template.resolutionPreset, partials }, ({ message }) => void problems.push(message));
  return problems;
}
