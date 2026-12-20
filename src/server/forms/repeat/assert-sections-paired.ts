import { ValidationError } from "@/lib/errors";
import { listSectionProblems } from "./list-section-problems";
import type { SectionField } from "./repeat-types";

// Refuses a reorder that leaves a start without its end (or an end without its start). A form that was already odd (an imported
// one) can still be reordered: only a marker problem the form did not have before is refused.
export function assertSectionsPaired(before: readonly (SectionField & { id: string })[], after: readonly (SectionField & { id: string })[]): void {
  // Marker problems are the two start/end lines; an unsupported question inside a section has its own wording.
  const isMarkerProblem = (problem: { text: string }) => problem.text.startsWith("A repeating section ");
  const previous = new Set(listSectionProblems(before).filter(isMarkerProblem).map((problem) => problem.text));
  const fresh = listSectionProblems(after).filter((problem) => isMarkerProblem(problem) && !previous.has(problem.text));
  if (fresh.length === 0) return;
  const fieldIds = fresh.map((problem) => after.find((field) => field.key === problem.key)?.id).filter((id): id is string => id !== undefined);
  throw new ValidationError("A repeating section needs its start above its end. Move the marker back.", { fieldIds });
}
