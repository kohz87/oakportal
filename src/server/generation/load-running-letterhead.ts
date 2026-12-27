import type { Ctx } from "@/lib/ctx/types";
import type { RunningChrome } from "@/lib/templates/letterhead-chrome";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";

// The header and footer the workspace's documents print on every page, for the sheets on the screen, or null when no letterhead is on.
export async function loadRunningLetterhead(ctx: Ctx): Promise<RunningChrome | null> {
  const letterhead = await loadLetterhead(ctx);
  return letterhead && loadLetterheadChrome(ctx, letterhead);
}
