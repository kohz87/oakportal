import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { notAddableText } from "@/lib/templates/library/not-addable-text";
import { librarySectionNode } from "@/lib/templates/library/library-section-node";
import { librarySectionNodes } from "@/lib/templates/library/library-section-nodes";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import { sectionAddStop } from "@/lib/templates/library/section-add-stop";
import { writtenSection } from "@/lib/templates/library/written-section";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { findScopeSectionIds } from "@/server/templates/word-section/find-scope-section-ids";

// nodes: the sections as a template would hold them. placeholders: what they say about their questions. clauses: what each of the library says, to seal (setup/seal-reading.ts). problems: why one
// cannot be put in, by its id; it is not in nodes then.
export type LoadedSections = { nodes: SectionNode[]; placeholders: unknown[]; clauses: { id: string; name: string; doc: unknown }[]; problems: Record<string, string> };

// The sections somebody added to one document, with their settings and words read here and never taken from whoever asks. One that is chosen here is there from the start, also where the library says
// that it starts switched off. evenBinned: one in the recycle bin counts, for a batch that was started before it went there.
export async function loadAddedSections(ctx: Ctx, added: readonly AddedSection[], evenBinned = false): Promise<LoadedSections> {
  const names = added.flatMap((one) => ("library" in one ? [one.library] : []));
  const select = { id: true, name: true, displayName: true, header: true, category: true, settings: true, content: true, contentJson: true, placeholders: true, deletedAt: true } as const;
  const rows = names.length === 0 ? [] : await getScopedDb(ctx).templatePartial.findMany({ where: { name: { in: [...new Set(names)] } }, orderBy: { deletedAt: { sort: "desc", nulls: "first" } }, select });
  const scopes = rows.length === 0 ? new Set<string>() : await findScopeSectionIds(ctx, rows.map((row) => row.id));
  // Whoever may not read the library gets nothing of it by sending a name, and isn't told what is there; a batch that was started has its sections already.
  const mayRead = names.length === 0 || evenBinned || (await hasPermission(ctx, "partials", "read"));
  const loaded: LoadedSections = { nodes: [], placeholders: [], clauses: [], problems: {} };
  for (const one of added) {
    if ("own" in one) {
      loaded.nodes.push(writtenSection(one.own, one.id));
      continue;
    }
    if (!mayRead) {
      loaded.problems[one.id] = "You may not read the library, so its section “" + one.library + "” cannot be put in. Ask whoever manages roles, or remove it here.";
      continue;
    }
    const row = rows.find(({ name }) => name === one.library);
    const label = row?.displayName?.trim() || one.library;
    const problem =
      !row ? "The section “" + label + "” is not in the library any more. Remove it here."
      : row.deletedAt && !evenBinned ? "The section “" + label + "” is in the recycle bin. Restore it there, or remove it here."
      : notAddableText([{ label, stop: sectionAddStop({ ...row, isUsed: scopes.has(row.id) }) ?? undefined }]);
    if (problem || !row) {
      loaded.problems[one.id] = problem;
      continue;
    }
    const source = { name: row.name, label, heading: row.header?.trim() || null, settings: readSectionSettings(row.settings, row.category) };
    const nodes = one.once ? librarySectionNodes(source, one.id) : [librarySectionNode(source, one.id)];
    loaded.nodes.push(...nodes.map((node) => (node.attrs.use === "off" ? { ...node, attrs: { ...node.attrs, use: "on" as const } } : node)));
    if (Array.isArray(row.placeholders)) loaded.placeholders.push(...(row.placeholders as unknown[]));
    if (!loaded.clauses.some(({ id }) => id === row.id)) loaded.clauses.push({ id: row.id, name: label, doc: row.contentJson });
  }
  return loaded;
}
