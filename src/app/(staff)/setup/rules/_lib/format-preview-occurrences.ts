import type { ComputedOccurrence } from "@/lib/deadlines/types";
import { formatDate } from "@/lib/time/format";
import type { PreviewCycle } from "./preview-cycle";

// Engine output as plain display text, one entry per cycle.
export function formatPreviewOccurrences(occurrences: readonly ComputedOccurrence[]): PreviewCycle[] {
  return occurrences.map((occurrence) => ({
    key: occurrence.key,
    label: occurrence.label,
    dueDate: formatDate(occurrence.dueDate),
    milestones: occurrence.milestones.map((milestone) => ({
      key: milestone.key,
      label: milestone.label,
      date: formatDate(milestone.date),
    })),
  }));
}
