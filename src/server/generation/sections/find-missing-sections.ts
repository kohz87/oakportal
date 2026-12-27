import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { linkedStrays } from "@/lib/templates/gone/linked-strays";
import { missingSectionKeys } from "@/lib/templates/gone/missing-section-keys";
import type { MissingSection } from "@/lib/templates/gone/missing-sections-text";
import { strayLinks } from "@/lib/templates/gone/stray-links";
import { withoutOffSections } from "@/lib/templates/gone/without-off-sections";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";

// The sections a document of this template would print a notice for instead of their words, by the name people know, with why, and in which section of the library a link that can't print stands. partials: the sections it is made with.
// ticks: those switched in this document; a link that can't print stops nothing in a section that is off, and when somebody switches it on the notice in the text does (text-stops.ts). One typed as a resolution is told by its own
// resolution (compose-batch-template.ts). None for a Word template, or one with stored HTML only: those print no sections.
export async function findMissingSections(ctx: Ctx, contentJson: unknown, partials: PartialMap, ticks: SectionTicks = {}): Promise<MissingSection[]> {
  if (isOakDocTemplate(contentJson) || !isTiptapNode(contentJson)) return [];
  const keys = missingSectionKeys(contentJson, partials);
  const printed = withoutOffSections(contentJson, ticks);
  const all = [...strayLinks(printed).map((one) => ({ ...one, within: undefined })), ...linkedStrays(printed, partials)].filter(({ name, typed }) => !typed && !keys.includes(name));
  const strays = all.filter((one, at) => all.findIndex(({ name, within }) => name === one.name && within === one.within) === at);
  if (keys.length + strays.length === 0) return [];
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { name: { in: [...keys, ...strays.flatMap(({ name, within }) => (within ? [name, within] : [name]))] } }, select: { name: true, displayName: true, contentJson: true, deletedAt: true } });
  const called = (name: string) => rows.find((one) => one.name === name)?.displayName ?? (name || "without a name");
  const placed = strays.map(({ name, within }): MissingSection => ({ name: called(name), why: "place", ...(within ? { within: called(within) } : {}) }));
  const missing = keys.map((key): MissingSection => {
    const row = rows.find((one) => one.name === key);
    return row ? { name: row.displayName ?? row.name, why: row.deletedAt ? "bin" : isOakDocTemplate(row.contentJson) ? "word" : "text" } : { name: key, why: "gone" };
  });
  return [...missing, ...placed];
}
