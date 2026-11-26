import type { Ctx } from "@/lib/ctx/types";
import { letterheadChrome, type RunningChrome } from "@/lib/templates/letterhead-chrome";
import { fileDataUri } from "./file-data-uri";

// The running header and footer for a letterhead, with its images embedded. With no header image, the logo is used.
export async function loadLetterheadChrome(
  ctx: Ctx,
  letterhead: {
    headerHtml: string | null;
    footerHtml: string | null;
    headerImageFileId: string | null;
    footerImageFileId: string | null;
    logoFileId?: string | null;
  },
): Promise<RunningChrome> {
  const [headerImageUri, footerImageUri] = await Promise.all([
    fileDataUri(ctx, letterhead.headerImageFileId ?? letterhead.logoFileId ?? null),
    fileDataUri(ctx, letterhead.footerImageFileId),
  ]);
  return letterheadChrome({
    headerHtml: letterhead.headerHtml,
    footerHtml: letterhead.footerHtml,
    headerImageUri,
    footerImageUri,
  });
}

