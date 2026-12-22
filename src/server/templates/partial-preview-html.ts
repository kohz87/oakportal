import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { nameMissingFields } from "@/lib/templates/name-missing-fields";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "./load-partial-map";
import { loadPreviewSnapshot } from "./load-preview-snapshot";

// The partial filled in with the sample company, as HTML. Null when the workspace has no company yet.
// Every value is escaped by the renderer, so the HTML is safe to place on the page.
export async function partialPreviewHtml(ctx: Ctx, doc: TiptapNode): Promise<string | null> {
  const snapshot = await loadPreviewSnapshot(ctx).catch((err: unknown) => {
    if (err instanceof NotFoundError) return null;
    throw err;
  });
  if (!snapshot) return null;
  const partials = await loadPartialMap(ctx, templatePartialKeys(doc));
  const data = buildSnapshotData({ ...snapshot, today: new Date() });
  return nameMissingFields(renderTemplateBody(doc, data, partials, "preview"));
}
