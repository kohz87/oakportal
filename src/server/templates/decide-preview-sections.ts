import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { decideSections, type SectionDecision } from "@/lib/templates/sections/decide-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import { loadPreviewSnapshot } from "./load-preview-snapshot";

// Which sections the preview prints before anything is ticked, and why: the rules read the same sample company as the preview. Without a
// rule to read, or without any company, the defaults decide.
export async function decidePreviewSections(ctx: Ctx, attrs: readonly SectionAttrs[]): Promise<SectionDecision[]> {
  await requirePermission(ctx, "templates", "read");
  const sections = attrs.map((one) => ({ attrs: one }));
  if (!attrs.some((one) => one.use !== "required" && wholeRule(one))) return decideSections(sections, { values: {} });
  const snapshot = await loadPreviewSnapshot(ctx).catch((err: unknown) => {
    if (err instanceof NotFoundError) return null;
    throw err;
  });
  return decideSections(sections, { values: snapshot ? sectionRuleValues(sections, buildSnapshotData({ ...snapshot, today: new Date() })) : {} });
}
