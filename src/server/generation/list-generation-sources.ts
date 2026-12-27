import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { partialMap } from "@/lib/templates/partial-map";
import { listSections } from "@/lib/templates/sections/list-sections";
import { printsNothing } from "@/lib/templates/prints-nothing";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { listUses } from "@/lib/templates/record-fields/list-uses";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { withDefinitions } from "@/lib/templates/own-fields/with-definitions";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { findGoneTemplates } from "./find-gone-templates";
import { askedFieldKeys } from "./asked-field-keys";
import { loadPartials } from "./load-partials";
import { templateFieldUses } from "./sections/template-field-uses";

// What the Generate wizard offers: active templates with something in them, with the keys each needs (those inside its standard clauses too), presets and companies.
// An Oakportal template says which version this is and since when; one with sections also says which section uses each key. lists: the
// company's lists it goes through ({{#each}}); recordKeys: the company fields a Word template names, for its file is not read here.
export async function listGenerationSources(ctx: Ctx) {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const [templates, presets, presetItems, companies, word, clauses, versions] = await Promise.all([
    db.documentTemplate.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, category: true, placeholders: true, version: true, content: true, contentJson: true, resolutionPreset: true },
    }),
    db.documentTemplatePreset.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.documentTemplatePresetItem.findMany({
      orderBy: { displayOrder: "asc" },
      select: { presetId: true, templateId: true },
    }),
    db.company.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, uen: true },
    }),
    findWordTemplateStates(ctx),
    loadPartials(ctx),
    db.documentTemplateVersion.findMany({ where: { template: { deletedAt: null, isActive: true } }, select: { templateId: true, version: true, createdAt: true } }),
  ]);
  const versionAt = new Map(versions.map((one) => [one.templateId + " " + one.version, one.createdAt.toISOString()]));
  const partials = partialMap(clauses);
  // What a preset names and this page does not offer: in the recycle bin, turned off, or still empty.
  const gone = await findGoneTemplates(ctx, presetItems.map((item) => item.templateId));
  const itemsOf = (presetId: string) => presetItems.filter((item) => item.presetId === presetId).map((item) => item.templateId);
  return {
    templates: templates.filter((template) => !printsNothing(template)).map((template) => {
      // A Word template's per-person questions are asked person by person, and picked people supply their own details.
      const state = word.get(template.id);
      const uses = state ? null : templateFieldUses(template, partials);
      const placeholderKeys = uses ? uses.map((use) => use.key) : askedFieldKeys(template.placeholders, state ?? null);
      const lists = uses && isTiptapNode(template.contentJson) ? listUses(template.contentJson, partials) : [];
      const recordKeys = state ? (readOakDocMetadata(template.contentJson)?.fieldTags ?? []).filter((tag) => tag.startsWith("company.")) : [];
      const sections = isTiptapNode(template.contentJson) ? listSections(template.contentJson).map(({ attrs }) => ({ attrs })) : [];
      return {
      ...(uses ? { version: template.version, versionAt: versionAt.get(template.id + " " + template.version) } : {}),
      ...(uses && sections.length > 0 ? { uses, sections } : {}),
      ...(lists.length > 0 ? { lists } : {}),
      ...(recordKeys.length > 0 ? { recordKeys } : {}),
      id: template.id,
      name: template.name,
      category: template.category,
      placeholderKeys,
      fieldSpecs: readFieldSpecs(uses && isTiptapNode(template.contentJson) ? withDefinitions(template.placeholders, template.contentJson, partials) : template.placeholders, placeholderKeys),
      wordTemplate: word.has(template.id),
      wordFileMissing: word.has(template.id) && word.get(template.id)?.fileReady === false,
      wordFileState: word.get(template.id)?.fileState ?? null,
      // An engagement letter is made for an agreement (Money > Agreements), not in this wizard.
      wordNeeds: [...(word.get(template.id)?.needs ?? []), ...(word.get(template.id)?.needsAgreement ? ["an agreement (use New agreement)"] : [])],
      };
    }),
    presets: presets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      templateIds: itemsOf(preset.id),
      gone: gone.filter((one) => itemsOf(preset.id).includes(one.id)),
    })),
    companies,
  };
}

