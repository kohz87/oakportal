import type { DocumentTemplate, Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { clauseLine } from "@/lib/templates/clause-line";
import { keepFieldSettings } from "@/lib/templates/fields/keep-field-settings";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { freePartialName } from "../free-partial-name";
import { insertPartial } from "../insert-partial";
import { partialReferenceName } from "../partial-reference-name";
import { prepareTemplateSave } from "../prepare-template-save";
import { prepareTemplateWrite } from "../prepare-template-write";
import { writeTemplateVersion } from "../versions/write-template-version";

// Makes sections of a template standard clauses, and lets the template use them: it prints and asks exactly what it did. Everything happens in
// the caller's transaction, which holds the template's lock, has checked its version and the permissions (partials:create and
// templates:update), and that each part named is a section that may be shared. Gives each clause's reference name by the section's place.
export async function shareSections(tx: ScopedTx, ctx: Ctx, userId: string, template: DocumentTemplate, places: readonly { piece: number; title: string }[]): Promise<Map<number, string>> {
  const doc = readLetter(template.contentJson as TiptapNode);
  const pieces = listPieces(doc);
  const names = new Map<number, string>();
  const content = [...(doc.content ?? [])];
  for (const { piece, title } of places) {
    const { from, blocks } = pieces[piece]!;
    const name = await freePartialName(tx, partialReferenceName(title));
    await insertPartial(tx, ctx, userId, { name, displayName: title, description: null, category: "OTHER" }, prepareTemplateWrite({ type: "doc", content: [...blocks] }, undefined, doc));
    content[from] = { ...content[from]!, content: [clauseLine(name)] };
    names.set(piece, name);
  }
  const prepared = await prepareTemplateSave(ctx, { ...doc, content }, tx, doc);
  const updated = await tx.documentTemplate.update({
    where: { id: template.id },
    data: { content: prepared.content, contentJson: prepared.contentJson, placeholders: keepFieldSettings(prepared.placeholders, template.placeholders) as Prisma.InputJsonValue, version: { increment: 1 } },
  });
  await writeTemplateVersion(tx, ctx, { before: template, after: updated, reason: "shared" });
  await writeAudit(tx, ctx, {
    action: "TEMPLATE_SECTIONS_SHARED",
    resource: "templates",
    resourceId: template.id,
    summary: "Made sections of template " + template.name + " standard clauses",
    before: { version: template.version },
    after: { version: updated.version, sections: places.map(({ piece }) => String(content[pieces[piece]!.from]!.attrs?.id)) },
  });
  return names;
}
