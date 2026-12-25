import type { Ctx } from "@/lib/ctx/types";
import type { PartialMap } from "@/lib/templates/render-types";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import { switchedByPlace } from "@/lib/templates/resolutions/switched-by-place";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadResolutionClauses } from "@/server/generation/resolutions/load-resolution-clauses";

// A template for its preview, with the resolutions it starts with as a new document has them. One that cannot be printed says why in its place. ticks: those given for the template's
// own sections: with the place for resolutions switched off none of them prints. As it is without any resolutions.
export async function previewResolutions(ctx: Ctx, doc: TiptapNode, preset: unknown, ticks: SectionTicks): Promise<{ doc: TiptapNode; partials: PartialMap; ticks: SectionTicks }> {
  const start = hasResolutionSlot(doc) ? readResolutionPreset(preset) : null;
  if (!start) return { doc, partials: new Map(), ticks };
  const found = await loadResolutionClauses(ctx, start.items.flatMap((item) => (item.kind === "PARTIAL" ? [item.partialId] : [])));
  const clauses = new Map([...found].map(([id, one]): [string, ResolutionClause] => [id, one.doc ? one : { ...one, doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "This resolution cannot be printed. " + one.problem }] }] } }]));
  const made = composeResolutions(doc, switchedByPlace(start, listSections(doc), ticks), clauses);
  return { doc: made.doc, partials: made.partials, ticks: { ...ticks, ...Object.fromEntries(made.off.map((id) => [id, false])) } };
}
