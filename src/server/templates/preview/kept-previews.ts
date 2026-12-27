import type { RenderedTemplatePdf } from "../render-template-pdf";

export type KeptPreview = { pdf: RenderedTemplatePdf; userId: string | null; workspaceId: string; templateId: string; timer: ReturnType<typeof setTimeout> };

const holder = globalThis as unknown as { oakportalKeptPreviews?: Map<string, KeptPreview> };

/** The PDFs just made for a tab, by the id in their address, the oldest first. In memory only, and one for all routes, however the build splits them. */
export const keptPreviews = (holder.oakportalKeptPreviews ??= new Map<string, KeptPreview>());
