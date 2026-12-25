import type { Ctx } from "@/lib/ctx/types";
import type { PartialMap } from "@/lib/templates/render-types";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadResolutionClauses } from "@/server/generation/resolutions/load-resolution-clauses";

// A template for its preview, with the resolutions it starts with as a new document has them. One that cannot be printed says why in its place. ticks: those given for the template's
// own sections: with the place for resolutions switched off none of them prints. As it is without any resolutions.
export async function previewResolutions(ctx: Ctx, doc: TiptapNode, preset: unknown, ticks: SectionTicks): Promise<{ doc: TiptapNode; partials: PartialMap; ticks: SectionTicks }> {
  const slots = listSections(doc).filter(({ attrs }) => attrs.repeat === "resolutions");
  const start = slots.length > 0 ? readResolutionPreset(preset) : null;
  if (!start) return { doc, partials: new Map(), ticks };
  const subject = listSections(doc).find(({ attrs }) => attrs.rule?.field === SUBJECT_LINE_KEY);
  const off = slots.some(({ attrs }) => ticks[attrs.id] === false);
  const found = await loadResolutionClauses(ctx, start.items.flatMap((item) => (item.kind === "PARTIAL" ? [item.partialId] : [])));
  const clauses = new Map([...found].map(([id, one]): [string, ResolutionClause] => [id, one.doc ? one : { ...one, doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "This resolution cannot be printed. " + one.problem }] }] } }]));
  const made = composeResolutions(doc, { subject: subject && ticks[subject.attrs.id] === false ? "" : start.subject, items: start.items.map((item) => (off ? { ...item, on: false as const } : item)) }, clauses);
  return { doc: made.doc, partials: made.partials, ticks: { ...ticks, ...Object.fromEntries(made.off.map((id) => [id, false])) } };
}
