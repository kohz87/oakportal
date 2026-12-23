import type { Ctx } from "@/lib/ctx/types";
import { DEFAULT_MARGINS, type PageMargins } from "@/lib/templates/template-page-css";
import { getLetterhead } from "./get-letterhead";
import { marginsOf } from "./margins-of";

// The page margins this workspace's templates print with when they have none of their own: the letterhead's, or Oakportal's when no letterhead is on.
export async function workspaceMargins(ctx: Ctx): Promise<PageMargins> {
  const letterhead = await getLetterhead(ctx);
  return letterhead?.isEnabled ? marginsOf(letterhead.pageMargins) : DEFAULT_MARGINS;
}
