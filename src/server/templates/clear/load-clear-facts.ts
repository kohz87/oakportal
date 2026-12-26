import type { ScopedTx } from "@/lib/db/scoped-types";
import { isRecord } from "@/lib/db/is-record";
import { countNoun } from "@/lib/labels/count-noun";
import { needsAgreement } from "@/lib/templates/agreement/needs-agreement";
import type { ClearFacts, ClearSection } from "@/lib/templates/clear/clear-types";
import { sectionLinks } from "@/lib/templates/clear/section-links";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { isAgreementLetterName } from "@/server/agreements/is-agreement-letter-name";
import { stepTemplateId } from "../switch/step-template-id";
import { loadAgreementUses } from "./load-agreement-uses";
import { loadDraftTemplates } from "./load-draft-templates";
import { loadOpenRunTemplates } from "./load-open-run-templates";
import type { WordAgreements } from "./read-word-agreements";

// Every live template and section with what holds it in place, and everything that points at one. Read with the plain client for the page and with the transaction's under the
// locks. No permission check: the callers have checked theirs. wordAgreements: from readWordAgreements. seesAutomations: false leaves their names out.
export async function loadClearFacts(tx: ScopedTx, workspaceId: string, { wordAgreements, seesAutomations }: { wordAgreements: WordAgreements; seesAutomations: boolean }): Promise<ClearFacts> {
  const live = { where: { deletedAt: null }, orderBy: [{ name: "asc" as const }, { id: "asc" as const }] };
  const [templates, sections, variants, agreements, conversions, presets, items, steps, automations, drafts, runs] = await Promise.all([
    tx.documentTemplate.findMany({ ...live, select: { id: true, name: true, category: true, isActive: true, contentJson: true, content: true, resolutionPreset: true } }),
    tx.templatePartial.findMany({ ...live, select: { id: true, name: true, displayName: true, category: true, contentJson: true, content: true } }),
    tx.serviceVariant.findMany({ where: { sowPartialId: { not: null } }, orderBy: { name: "asc" }, select: { name: true, sowPartialId: true, deletedAt: true } }),
    loadAgreementUses(tx),
    tx.documentTemplateVersion.findMany({ where: { reason: "converted" }, select: { templateId: true, details: true } }),
    tx.documentTemplatePreset.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    tx.documentTemplatePresetItem.findMany({ orderBy: { displayOrder: "asc" }, select: { presetId: true, templateId: true } }),
    tx.automationStep.findMany({ where: { actionType: "PREPARE_DOCUMENT" }, orderBy: { id: "asc" }, select: { automationId: true, config: true } }),
    tx.automation.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } }),
    loadDraftTemplates(tx, workspaceId),
    loadOpenRunTemplates(tx),
  ]);
  const links = sectionLinks(sections);

  const locks = new Map<string, string>();
  for (const { id, contentJson } of templates) {
    const used = agreements.templates.get(id) ?? 0;
    const file = readOakDocMetadata(contentJson);
    if (used > 0) locks.set(id, "Used by " + countNoun(used, "service agreement"));
    else if (needsAgreement(contentJson) || wordAgreements.held.has(id) || (file !== null && [...(file.unsupportedTags ?? []), ...file.fieldTags].some(isAgreementTag))) locks.set(id, "Holds a service agreement");
  }
  // The Word template a locked one was made from is the way back to it.
  const locked = templates.filter((one) => locks.has(one.id));
  for (const one of locked) {
    for (const { templateId, details } of conversions) {
      const source = templateId === one.id && isRecord(details) ? details.sourceTemplateId : null;
      if (typeof source === "string" && !locks.has(source)) locks.set(source, "Word original of " + one.name);
    }
  }

  const sectionLock = (id: string): Pick<ClearSection, "lock" | "scopeOf"> => {
    const services = variants.filter((one) => one.sowPartialId === id);
    const scopeOf = [...new Set(services.filter((one) => one.deletedAt === null).map((one) => one.name))];
    const lock = scopeOf.length > 0 ? "Scope of " + scopeOf[0] + (scopeOf.length > 1 ? " and " + (scopeOf.length - 1) + " more" : "") : services.length > 0 ? "Scope of " + services[0]!.name + ", an archived service" : agreements.scopes.has(id) ? "Scope in a service agreement" : null;
    return { lock, scopeOf };
  };

  return {
    templates: templates.map(({ id, name, category, isActive, contentJson, content, resolutionPreset }) => {
      const lock = locks.get(id) ?? null;
      const suggested = lock !== null ? null : wordAgreements.unread.has(id) ? "Its Word file can't be read, so it may hold a service agreement" : isAgreementLetterName({ name, category }) ? "Named like an engagement letter" : null;
      return { id, name, category, isActive, word: isOakDocTemplate(contentJson), prints: links(contentJson, resolutionPreset, content), lock, suggested };
    }),
    sections: sections.map(({ id, name, displayName, category, contentJson, content }) => ({ id, name: displayName ?? name, category, prints: links(contentJson, null, content).filter((one) => one !== id), ...sectionLock(id) })),
    presets: presets.map((preset) => ({ ...preset, templateIds: items.filter((item) => item.presetId === preset.id).map((item) => item.templateId) })),
    drafts,
    automations: automations.flatMap(({ id, name, status }) =>
      steps.flatMap((step) => {
        const templateId = step.automationId === id ? stepTemplateId(step.config) : null;
        return templateId === null ? [] : [{ id, name: seesAutomations ? name : null, on: status === "ENABLED", templateId }];
      }),
    ),
    runs: runs.map((one) => one.templateId),
  };
}
