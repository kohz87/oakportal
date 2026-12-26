import { newSectionId } from "./new-section-id";

// The id of a section that is added to one document (is-added-section.ts).
export function newAddedId(): string {
  return "here-" + newSectionId();
}
