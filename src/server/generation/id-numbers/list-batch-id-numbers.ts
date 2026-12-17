import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";
import { loadOakDocItems } from "../load-oak-doc-items";
import { loadPartials } from "../load-partials";
import { findIdTargets } from "./find-id-targets";
import { idFieldsInTemplate } from "./id-fields-in-template";
import { idKeysInFill } from "./id-keys-in-fill";

// The ID numbers a batch is about to print, for the one audit entry written when it starts: the field names and how many people.
// Nothing is decrypted. A document that cannot be read here is left out; its render records it, or fails.
export async function listBatchIdNumbers(
  ctx: Ctx,
  documents: readonly { templateId: string; companyId: string; picks: Readonly<Record<string, readonly string[]>> | null }[],
): Promise<{ fields: string[]; count: number }> {
  const db = getScopedDb(ctx);
  const templates = await db.documentTemplate.findMany({ where: { id: { in: documents.map((document) => document.templateId) } }, select: { id: true, content: true, contentJson: true } });
  const partials = await loadPartials(ctx);
  const fields = new Set<string>();
  const keys = new Set<string>();
  // Each template's Word file is read once, however many companies the batch has.
  const scans = new Map<string, string[]>();
  for (const document of documents) {
    const template = templates.find((row) => row.id === document.templateId);
    if (!template) continue;
    try {
      if (isOakDocTemplate(template.contentJson)) {
        let tags = scans.get(template.id);
        if (!tags) {
          const file = await readWordTemplateFileState(template.contentJson);
          tags = file.state === "ready" ? (await scanOakDocFile(file.bytes)).controlTags : [];
          scans.set(template.id, tags);
        }
        if (!tags.some((tag) => tag.endsWith(".identificationNumber"))) continue;
        const { company } = await loadCompanySnapshot(ctx, document.companyId);
        const { items, singles } = await loadOakDocItems(ctx, { companyId: document.companyId, documentId: "", tags, company, picks: document.picks });
        const idKeys = Object.fromEntries(Object.entries(singles).flatMap(([tag, item]) => (item?.idKey ? [[tag + ".identificationNumber", item.idKey]] : [])));
        const found = idKeysInFill({ items, idKeys }, tags);
        found.fields.forEach((field) => fields.add(field));
        found.keys.forEach((key) => keys.add(key));
        continue;
      }
      const used = isTiptapNode(template.contentJson) ? templatePartialKeys(template.contentJson) : [];
      const included = partials.filter((partial) => used.includes(partial.name)).map((partial) => JSON.stringify(partial.contentJson));
      const printed = idFieldsInTemplate({ content: template.content, partials: included, controlTags: null });
      if (printed.length === 0) continue;
      const { company } = await loadCompanySnapshot(ctx, document.companyId);
      printed.forEach((field) => fields.add(field));
      company.officers.forEach((officer) => keys.add("officer:" + officer.id));
    } catch {
      continue;
    }
  }
  const targets = await findIdTargets(ctx, [...keys]);
  return { fields: [...fields].sort(), count: new Set(targets.map((target) => target.person)).size };
}
