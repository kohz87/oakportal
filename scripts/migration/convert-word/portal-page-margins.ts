import type { Ctx } from "../../../src/lib/ctx/types";
import { DEFAULT_MARGINS, type PageMargins } from "../../../src/lib/templates/template-page-css";
import { getLetterhead } from "../../../src/server/templates/get-letterhead";
import { marginsOf } from "../../../src/server/templates/margins-of";

// The page margins Oakportal prints this workspace's templates with: the letterhead's, or its own when no letterhead is on.
export async function portalPageMargins(ctx: Ctx): Promise<PageMargins> {
  const letterhead = await getLetterhead(ctx);
  return letterhead?.isEnabled ? marginsOf(letterhead.pageMargins) : DEFAULT_MARGINS;
}
