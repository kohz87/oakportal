import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import { liveItemSpecs } from "@/lib/live-doc/live-item-specs";
import { hasPermission } from "@/lib/permissions/has-permission";
import { EMPTY_DETAILS_HIDDEN } from "@/lib/templates/empty-details/hides-empty-details";
import { missingSectionsText } from "@/lib/templates/gone/missing-sections-text";
import { withDefinitions } from "@/lib/templates/own-fields/with-definitions";
import { partialMap } from "@/lib/templates/partial-map";
import { addedSectionSchema } from "@/lib/templates/sections/document-sections-schema";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addedClashes } from "../../added/added-clashes";
import { loadAddedSections } from "../../added/load-added-sections";
import { loadPartials } from "../../load-partials";
import { documentRefSchema } from "../../schemas";
import { findMissingSections } from "../../sections/find-missing-sections";
import type { BatchTemplate } from "../../sections/load-batch-templates";
import { loadItemParts } from "../../sections/load-item-parts";
import { templateFieldUses } from "../../sections/template-field-uses";
import { makeLiveItem } from "../make-live-item";
import { openLiveDraft } from "../open-live-draft";
import { sectionMac, type SignedSection } from "./signed-section";

const inputSchema = documentRefSchema.extend({ added: z.array(addedSectionSchema).min(1).max(100) });

// The sections somebody wants to add to a live draft, made for it: the words of the library as they are now, the values of its company, and its people. Nothing is saved. Refuses one that can't be put in, by
// name, and any document that is no draft (openLiveDraft).
export async function pickLiveSections(ctx: Ctx, input: unknown): Promise<SignedSection> {
  const { documentId, added } = parseOrThrow(inputSchema, input);
  const { doc, live } = await openLiveDraft(ctx, documentId);
  if (!doc.companyId) throw new ConflictError("This document has no company, so its sections cannot be filled in.");
  if (added.some((one) => "library" in one) && !(await hasPermission(ctx, "partials", "read"))) throw new ValidationError("You may not read the library, so nothing of it can be added. Write the section yourself.");
  const partials = partialMap(await loadPartials(ctx));
  const loaded = await loadAddedSections(ctx, added);
  const { nodes, problems } = addedClashes([...liveFieldSpecs(live.state).map((spec) => ({ ...spec, source: "set" as const })), ...liveItemSpecs(live.state)], loaded, partials);
  const [problem] = Object.values({ ...loaded.problems, ...problems });
  if (problem) throw new ValidationError(problem);
  const contentJson = { type: "doc", ...(live.state.emptyDetails ? { attrs: { emptyDetails: EMPTY_DETAILS_HIDDEN } } : {}), content: nodes };
  const placeholders = withDefinitions(loaded.placeholders, contentJson, partials);
  const missing = await findMissingSections(ctx, contentJson, partials);
  if (missing.length > 0) throw new ValidationError(missingSectionsText("This", missing));
  const template: BatchTemplate = { id: doc.templateId ?? "", name: doc.title, category: "OTHER", version: 1, pageSize: "A4", content: "", contentJson, placeholders, resolutionPreset: null, uses: templateFieldUses({ category: "OTHER", contentJson, placeholders }, partials), sections: nodes };
  // All of them are on: whoever adds one wants it.
  const configuration = { sections: nodes.map(({ attrs }) => ({ id: attrs.id, on: true, by: attrs.use === "required" ? "required" : "default" })) };
  const parts = await loadItemParts(ctx, { configuration, since: new Date(), companyId: doc.companyId, documentId, master: {}, template, templates: [template], partials });
  const made = await makeLiveItem(ctx, { template, partials, parts, configuration, companyId: doc.companyId });
  if ("refused" in made) throw new ValidationError("This " + made.refused);
  const json = JSON.stringify(made.live);
  return { json, mac: sectionMac(ctx.workspaceId, documentId, json) };
}
