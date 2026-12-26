import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import { repairSections } from "@/server/templates/convert-word/repair-sections";
import { readWordClause } from "./read-word-clause";

// The standard clauses the resolutions of a document are made from, by id, as they are now. One that is gone, has no text or cannot be read is here too, with what is wrong: it
// never prints as nothing. evenBinned: one in the recycle bin counts, for a batch that was started before it went there.
export async function loadResolutionClauses(ctx: Ctx, ids: readonly string[], evenBinned = false): Promise<Map<string, ResolutionClause>> {
  const wanted = [...new Set(ids)];
  if (wanted.length === 0) return new Map();
  const db = getScopedDb(ctx);
  const rows = await repairSections(db, await db.templatePartial.findMany({ where: { id: { in: wanted } }, select: { id: true, name: true, displayName: true, content: true, contentJson: true, placeholders: true, deletedAt: true } }));
  const clauses = await Promise.all(
    wanted.map(async (id): Promise<ResolutionClause> => {
      const row = rows.find((one) => one.id === id);
      if (!row) return { id, name: "A standard clause", doc: null, placeholders: [], problem: "Its standard clause is not in this workspace." };
      const name = row.displayName ?? row.name;
      const isWord = isOakDocTemplate(row.contentJson);
      const reference = isWord ? {} : { reference: row.name };
      // By its name it is told which one is missing, a Word file too.
      const broken = (problem: string): ResolutionClause => ({ id, name, reference: row.name, doc: null, placeholders: [], problem });
      if (row.deletedAt && !evenBinned) return broken("Its section “" + name + "” is in the recycle bin. Restore it there, or take this resolution out.");
      if (isWord) {
        const word = await readWordClause(row.contentJson, row.placeholders);
        return typeof word === "string" ? broken("Its standard clause “" + name + "” cannot be used. " + word) : { id, name, ...word };
      }
      const { contentJson: doc } = row;
      if (!isTiptapNode(doc) || !(collectTextBlocks(doc).some((text) => text.trim() !== "") || holdsNodeType(doc, OAK_SIGNATURE))) {
        return broken("Its standard clause “" + name + "” " + (isBlankHtml(row.content) ? "has no text yet." : "holds only older text, which cannot be used here. Open it in Setup › Templates › Sections and publish it."));
      }
      return { id, name, ...reference, doc, placeholders: Array.isArray(row.placeholders) ? row.placeholders : [] };
    }),
  );
  return new Map(clauses.map((clause) => [clause.id, clause]));
}
