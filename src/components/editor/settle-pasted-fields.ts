import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { FIELD_DATA, readFieldAttrs } from "./read-field-attrs";

// Pasted HTML with only the fields this document has too: any other arrives as the words it showed where it was copied, and a reference to a
// section this document does not have as nothing.
export function settlePastedFields(html: string, state: LiveState | null): string {
  if (!state || !html.includes("data-oak-")) return html;
  const box = document.createElement("template");
  box.innerHTML = html;
  for (const element of box.content.querySelectorAll("[" + FIELD_DATA + "]")) {
    const attrs = readFieldAttrs(element);
    if (!attrs || !readLiveField(state, attrs)) element.replaceWith(element.textContent ?? "");
  }
  for (const element of box.content.querySelectorAll("[data-oak-ref]")) {
    if (!state.sectionOrder.includes(element.getAttribute("data-oak-ref") ?? "")) element.remove();
  }
  return box.innerHTML;
}
