import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { repairConverted } from "../convert-word/repair-converted";
import { buildComposedDoc } from "@/lib/templates/compose/build-composed-doc";
import type { ComposedFrom } from "@/lib/templates/compose/composed-from";
import { findPiece } from "@/lib/templates/compose/find-piece";
import { mergeQuestions } from "@/lib/templates/compose/merge-questions";
import { EMPTY_DETAILS_HIDDEN, hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import { mergeFieldSettings } from "@/lib/templates/fields/merge-field-settings";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { pageAttrs } from "@/lib/templates/margins/page-attrs";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { insertTemplate } from "../insert-template";
import { lockTemplate } from "../lock-template";
import { prepareTemplateSave } from "../prepare-template-save";
import { requirePersonWriter } from "../require-person-writer";
import { templateInputSchema } from "../schemas";
import { checkPicks } from "./check-picks";
import { composeInputSchema } from "./compose-input-schema";
import { composeSource } from "./compose-source";
import { loadClauses } from "./load-clauses";
import { pickedBlocks } from "./picked-blocks";
import { shareSections } from "./share-sections";

// Makes a template from parts of other ones, in the order given, with the page size, margins, font and category of the first. An own copy has nothing to do
// with its source afterwards. A section made a standard clause is changed in its own template too; the new clause, that template's new
// version and the new template are stored together or not at all.
export async function composeTemplate(ctx: Ctx, input: unknown): Promise<{ id: string; name: string }> {
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "create");
  await requirePermission(ctx, "templates", "read");
  const { name, picks, answers } = parseOrThrow(composeInputSchema, input);
  return getScopedDb(ctx)
    .$transaction(async (tx) => {
      const ids = [...new Set(picks.map((pick) => pick.templateId))].sort();
      // Always in the same order, so two people sharing sections of the same templates never wait for each other.
      for (const id of ids) if (picks.some((pick) => pick.templateId === id && pick.mode === "linked")) await lockTemplate(tx, ctx.workspaceId, id);
      const found = await tx.documentTemplate.findMany({ where: { id: { in: ids }, deletedAt: null } });
      const rows = new Map<string, (typeof found)[number]>();
      for (const row of found) rows.set(row.id, { ...row, contentJson: await repairConverted(tx, row.id, row.contentJson) });
      if (rows.size < ids.length) throw new NotFoundError("A picked template is no longer there. Reload the page and pick again.");
      const stale = picks.find((pick) => rows.get(pick.templateId)!.version !== pick.version);
      if (stale) throw new ConflictError("“" + rows.get(stale.templateId)!.name + "” was changed since you opened this page. Reload the page and pick again.");
      const clauses = await loadClauses(tx);
      const sources = [...rows.values()].map((row) => composeSource(row, clauses));
      const toShare = checkPicks(sources, picks);
      if (toShare.length > 0) {
        await requirePermission(ctx, "partials", "create");
        await requirePermission(ctx, "templates", "update");
      }
      const { open, settings } = mergeQuestions(sources, picks, new Map(answers.map((answer) => [answer.key, answer.templateId])));
      if (open.length > 0) throw new ValidationError("Choose how to ask “" + open[0]!.label + "”.");
      const shared = new Map<string, Map<number, string>>();
      for (const id of ids) {
        const own = toShare.filter((pick) => pick.templateId === id);
        if (own.length > 0) shared.set(id, await shareSections(tx, ctx, userId, rows.get(id)!, own));
      }
      const composed = buildComposedDoc(
        picks.map(({ templateId, piece, mode }) => {
          const { section, blocks } = listPieces(readLetter(rows.get(templateId)!.contentJson as TiptapNode))[piece]!;
          return { source: templateId, piece, attrs: section?.attrs ?? null, title: findPiece(sources, { templateId, piece })!.piece.title, blocks: pickedBlocks(blocks, mode, clauses.docs, shared.get(templateId)?.get(piece)) };
        }),
        newId,
      );
      const first = rows.get(picks[0]!.templateId)!;
      const own = pageAttrs(first.contentJson);
      // Gaps are only hidden where every part was made that way.
      const hidden = [...rows.values()].every((row) => hidesEmptyDetails(row.contentJson)) ? { emptyDetails: EMPTY_DETAILS_HIDDEN } : {};
      const contentJson = { ...composed, ...own, ...("emptyDetails" in hidden ? { attrs: { ...own.attrs, ...hidden } } : {}) };
      const { contentJson: doc, ...data } = parseOrThrow(templateInputSchema, { name, category: first.category, pageSize: first.pageSize, contentJson });
      const prepared = await prepareTemplateSave(ctx, doc!, tx);
      const from = ids.map((id) => ({ templateId: id, name: rows.get(id)!.name, version: rows.get(id)!.version, sections: picks.filter((pick) => pick.templateId === id).length }));
      const row = await insertTemplate(
        tx, ctx, userId, data,
        { ...prepared, placeholders: mergeFieldSettings(prepared.placeholders, settings) as Prisma.InputJsonArray },
        {
          reason: "composed",
          details: { sources: from } satisfies ComposedFrom,
          // A template nobody has checked yet does not go live through a copy.
          isActive: [...rows.values()].every((source) => source.isActive),
          audit: { action: "TEMPLATE_CREATED", summary: "Created template " + data.name + " from sections", after: { sections: picks.length, sources: from.map(({ templateId, version }) => ({ templateId, version })) } },
        },
      );
      return { id: row.id, name: row.name };
    })
    .catch((err: unknown) => {
      if ((err as { code?: string }).code === "P2002") throw new ConflictError("Somebody has just made a standard clause with the same name. Press Create template again.");
      throw err;
    });
}
