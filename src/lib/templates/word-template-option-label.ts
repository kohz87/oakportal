import { WORD_TEMPLATE_SHORT_LABEL } from "./word-template-notes";

// The text of one template in a pick list: "Name · Word · from Oakcloud", then the reason it cannot be used when there is one.
export function wordTemplateOptionLabel(name: string, isWord: boolean, reason?: string): string {
  const base = isWord ? name + " · " + WORD_TEMPLATE_SHORT_LABEL : name;
  return reason ? base + " · " + reason : base;
}
