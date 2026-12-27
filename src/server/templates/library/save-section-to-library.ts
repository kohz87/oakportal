import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { clauseLine } from "@/lib/templates/clause-line";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { groupShare } from "@/lib/templates/library/group-share";
import { sectionShareProblem } from "@/lib/templates/library/section-share-problem";
import { splitHeading } from "@/lib/templates/library/split-heading";
import { fieldDefinitionsSchema } from "@/lib/templates/own-fields/field-definition-schema";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { sectionNodeSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { repairConverted } from "../convert-word/repair-converted";
import { createPartialFromName } from "../create-partial-from-name";

const inputSchema = z.object({ templateId: z.string().min(1).max(64), section: sectionNodeSchema, part: sectionNodeSchema.optional(), fields: fieldDefinitionsSchema.optional() });

// Puts a section of a template, as it is in the editor now, in the library: its wording, name, and how it starts. content is what the section of the template holds from
// then on, its heading and a link to the library, and wording what the library has of it; the template itself is not saved here, so its editor puts the link in and saves as always. Its rule stays with the template.
// part: what stands under its heading for each person (parts/head-ids.ts); under is what that holds from then on, and content stays the heading. fields: those made in the template, of which the section takes along the ones it names.
export async function saveSectionToLibrary(ctx: Ctx, input: unknown): Promise<{ id: string; name: string; content: TiptapNode[]; under?: TiptapNode[]; wording: TiptapNode }> {
  const { templateId, section, part, fields } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "templates", "update");
  await requirePermission(ctx, "partials", "create");
  const db = getScopedDb(ctx);
  const template = await db.documentTemplate.findFirst({ where: { id: templateId, deletedAt: null }, select: { contentJson: true } });
  if (!template) throw new NotFoundError("Template not found.");
  const blocks = [...(section.content ?? []), ...(part?.content ?? [])];
  const names = templatePartialKeys({ type: "doc", content: [...blocks] });
  const headings = new Map((await db.templatePartial.findMany({ where: { deletedAt: null, name: { in: names } }, select: { name: true, header: true } })).map((one) => [one.name, one.header?.trim() || null]));
  const problem = sectionShareProblem(blocks, (name) => headings.get(name) ?? null);
  if (problem) throw new ValidationError(problem + ".");
  const { title, numbered, numberStop, use, pageBreakBefore } = section.attrs;
  const { repeat, posts } = (part ?? section).attrs;
  const shared = part && groupShare([section, part]);
  if (shared && "problem" in shared) throw new ValidationError(shared.problem + ".");
  const { header, above, body } = shared ? { ...shared, above: section.content ?? [] } : numbered ? splitHeading(blocks, title) : { header: null, above: [], body: blocks };
  // With the template's own text as its page has it, so the fonts and sizes keep its rule and the paper looks the same.
  const { value } = await createPartialFromName(ctx, sectionLabel(title), {
    category: (numbered ? SECTION_KINDS.resolution : SECTION_KINDS.ordinary).category,
    contentJson: { type: "doc", ...(fields?.length ? { attrs: { fields } } : {}), content: body },
    header: header ?? undefined,
    settings: { use, numbered, numberStop: numberStop ?? false, pageBreakBefore, repeat, posts: posts ?? null },
  }, await repairConverted(db, templateId, template.contentJson));
  return { id: value.id, name: value.name, ...(part ? { content: above, under: [clauseLine(value.name)] } : { content: [...above, clauseLine(value.name)] }), wording: value.contentJson as unknown as TiptapNode };
}
