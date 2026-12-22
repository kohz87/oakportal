import type { Ctx } from "@/lib/ctx/types";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import type { PartialMap } from "@/lib/templates/render-types";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { printedTemplateText } from "@/lib/templates/sections/printed-template-text";
import type { CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { personIdFields } from "@/lib/templates/company-answers/person-id-fields";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";
import { loadOakDocItems } from "../load-oak-doc-items";
import type { BatchTemplate } from "../sections/load-batch-templates";
import { resolveCompanyAnswers, type ResolvedAnswers } from "../sources/resolve-company-answers";
import { findIdTargets } from "./find-id-targets";
import { idFieldsInTemplate } from "./id-fields-in-template";
import { idKeysInFill } from "./id-keys-in-fill";

// The ID numbers a batch is about to print, for the one audit entry written when it starts: the field names and how many people.
// Nothing is decrypted. A number that only a section left out would print is not counted. A document that cannot be read here is left out; its render records it, or fails.
export async function listBatchIdNumbers(
  ctx: Ctx,
  documents: readonly { template: BatchTemplate; decisions: readonly SectionDecision[]; companyId: string; picks: Readonly<Record<string, readonly string[]>> | null }[],
  partials: PartialMap,
  asked: { questions: readonly CompanyQuestion[]; answers: Readonly<Record<string, Readonly<Record<string, StoredCompanyAnswer>>>> } = { questions: [], answers: {} },
): Promise<{ fields: string[]; count: number }> {
  const fields = new Set<string>();
  const keys = new Set<string>();
  // Each template's Word file is read once, however many companies the batch has.
  const scans = new Map<string, string[]>();
  const supplied = personIdFields(asked.questions);
  // Each company's own answers are read once, however many templates the batch has.
  const resolved = new Map<string, ResolvedAnswers["idKeys"]>();
  for (const document of documents) {
    const { template, decisions } = document;
    try {
      if (!resolved.has(document.companyId)) {
        const answers = asked.answers[document.companyId] ?? {};
        resolved.set(document.companyId, (await resolveCompanyAnswers(ctx, { companyId: document.companyId, answers, questions: asked.questions, since: new Date() })).idKeys);
      }
      const answered = resolved.get(document.companyId) ?? {};
      if (isOakDocTemplate(template.contentJson)) {
        let tags = scans.get(template.id);
        if (!tags) {
          const file = await readWordTemplateFileState(template.contentJson);
          tags = file.state === "ready" ? (await scanOakDocFile(file.bytes)).controlTags : [];
          scans.set(template.id, tags);
        }
        if (!tags.some((tag) => tag.endsWith(".identificationNumber") || tag in answered)) continue;
        const { company } = await loadCompanySnapshot(ctx, document.companyId);
        const { items, singles } = await loadOakDocItems(ctx, { companyId: document.companyId, documentId: "", tags, company, picks: document.picks });
        const idKeys = { ...answered, ...Object.fromEntries(Object.entries(singles).flatMap(([tag, item]) => (item?.idKey ? [[tag + ".identificationNumber", item.idKey]] : []))) };
        const found = idKeysInFill({ items, idKeys }, tags);
        found.fields.forEach((field) => fields.add(field));
        found.keys.forEach((key) => keys.add(key));
        continue;
      }
      const printed = idFieldsInTemplate({ content: printedTemplateText(template, decisions, partials), controlTags: null, supplied });
      for (const [field, key] of Object.entries(answered)) {
        if (!printed.includes(field)) continue;
        fields.add(field);
        keys.add(key);
      }
      const listed = printed.filter((field) => !supplied.includes(field));
      if (listed.length === 0) continue;
      const { company } = await loadCompanySnapshot(ctx, document.companyId);
      listed.forEach((field) => fields.add(field));
      company.officers.forEach((officer) => keys.add("officer:" + officer.id));
    } catch {
      continue;
    }
  }
  const targets = await findIdTargets(ctx, [...keys]);
  return { fields: [...fields].sort(), count: new Set(targets.map((target) => target.person)).size };
}
