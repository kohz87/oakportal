import type { Ctx } from "@/lib/ctx/types";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import type { TemplateKeys } from "./keys-to-give";
import { neededTemplateKeys } from "./needed-template-keys";
import { documentTemplate } from "./resolutions/document-template";
import { loadBatchTemplates } from "./sections/load-batch-templates";

// The keys an agent or an automation gives for each of these templates, by template id. A template that starts with resolutions asks what those ask; the text for other
// resolutions may always be given in their place, and then nothing they ask is needed (keys-to-give.ts). Reads only.
export async function listNeededKeys(ctx: Ctx, templateIds: readonly string[]): Promise<Map<string, TemplateKeys>> {
  if (templateIds.length === 0) return new Map();
  const { templates, partials } = await loadBatchTemplates(ctx, templateIds.map((id) => ({ id, version: null })));
  return new Map(
    await Promise.all(
      templates.map(async (template): Promise<[string, TemplateKeys]> => {
        const ask = async (master: Record<string, string>) => {
          const made = await documentTemplate(ctx, { template, master, preset: template.resolutionPreset, partials }, () => undefined);
          return { takesText: made.list !== null, keys: neededTemplateKeys(made.template, made.partials) };
        };
        const { takesText, keys } = await ask({});
        if (!takesText || keys.includes(RESOLUTIONS_TEXT_KEY)) return [template.id, { keys, withText: null }];
        // The wording stands for whatever will be typed: it asks nothing itself.
        return [template.id, { keys, withText: [...new Set([...(await ask({ [RESOLUTIONS_TEXT_KEY]: "## A\nA" })).keys, RESOLUTIONS_TEXT_KEY])] }];
      }),
    ),
  );
}
