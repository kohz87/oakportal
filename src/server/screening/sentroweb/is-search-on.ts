import { FORM } from "./selectors";
import type { SentrowebTab } from "./session-types";

// Whether SEARCH can be pressed.
export async function isSearchOn({ page }: SentrowebTab): Promise<boolean> {
  return (await page.$(FORM.submitOn)) !== null;
}
