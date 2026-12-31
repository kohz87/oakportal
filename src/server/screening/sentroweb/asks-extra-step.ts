import type { SentrowebTab } from "./session-types";
import { PATTERNS } from "./selectors";

// Whether the page asks for a step that only a person can do, such as a one-time code.
export async function asksExtraStep({ page }: SentrowebTab): Promise<boolean> {
  const text = await page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
  return PATTERNS.extraStep.test(text);
}
