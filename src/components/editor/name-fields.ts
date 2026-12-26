import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { readFieldLook } from "./read-field-look";

// Puts the plain name of each field, in the letters it prints in, in the place of its code, in wording that is only shown.
export function nameFields(box: HTMLElement): void {
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walk.nextNode()) texts.push(walk.currentNode as Text);
  for (const text of texts) {
    const found = [...text.data.matchAll(FIELD_TOKEN)];
    if (found.length === 0) continue;
    const look = readFieldLook(text.parentElement?.closest("[data-oak-field-look]")?.getAttribute("data-oak-field-look") ?? null);
    let done = 0;
    const parts = found.flatMap((field) => {
      const named = document.createElement("span");
      named.className = "oak-field oak-field-filled";
      named.textContent = fieldPlaceholder(field[1]!, look);
      const before = text.data.slice(done, field.index);
      done = field.index + field[0].length;
      return [before, named];
    });
    text.replaceWith(...parts, text.data.slice(done));
  }
}
