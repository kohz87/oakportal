import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";

// The form must still have the name as it was typed: a form that is drawn again late can clear it.
export async function verifyName({ page }: SentrowebTab, name: string): Promise<void> {
  if ((await page.$eval(FORM.name, (input) => (input as HTMLInputElement).value)) !== name) throw new SentrowebError("LAYOUT_CHANGED");
}
