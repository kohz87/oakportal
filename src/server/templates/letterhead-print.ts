import type { Ctx } from "@/lib/ctx/types";
import type { LetterheadPrint } from "@/lib/templates/letterhead-chrome";
import { letterheadImageUri } from "./letterhead-image-uri";

// The letterhead as the PDF renderer needs it: sanitized HTML plus header and footer images as data URIs.
export async function letterheadPrint(
  ctx: Ctx,
  letterhead: { headerHtml: string | null; footerHtml: string | null; headerImageFileId: string | null; footerImageFileId: string | null },
): Promise<LetterheadPrint> {
  return {
    headerHtml: letterhead.headerHtml,
    footerHtml: letterhead.footerHtml,
    headerImageUri: await letterheadImageUri(ctx, letterhead.headerImageFileId),
    footerImageUri: await letterheadImageUri(ctx, letterhead.footerImageFileId),
  };
}
