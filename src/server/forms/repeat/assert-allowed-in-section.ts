import { ValidationError } from "@/lib/errors";
import { isRefusedInSection } from "./is-refused-in-section";
import { readRepeatSections } from "./read-repeat-sections";
import type { SectionField } from "./repeat-types";

// A file upload, a signature or a name check cannot go inside a repeating section. Moving one in is refused; one that is
// already inside may move about within the section.
export function assertAllowedInSection(before: readonly (SectionField & { id: string })[], after: readonly (SectionField & { id: string })[]): void {
  const insideBefore = new Set(readRepeatSections(before).flatMap((section) => section.fields.filter((field) => isRefusedInSection(field.type)).map((field) => field.id)));
  const moved = readRepeatSections(after).some((section) => section.fields.some((field) => isRefusedInSection(field.type) && !insideBefore.has(field.id)));
  if (moved) throw new ValidationError("A file upload, signature or name check cannot go inside a repeating section.");
}
