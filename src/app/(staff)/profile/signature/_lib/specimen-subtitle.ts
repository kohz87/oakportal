import { formatDate } from "@/lib/time/format";

// Card subtitle of a saved signature or initials. An unsaved one has no subtitle, since its empty box already says nothing is saved.
export function specimenSubtitle(image: string | null, updatedAt: Date | null | undefined): string | undefined {
  if (!image || !updatedAt) return undefined;
  return "Saved · last updated " + formatDate(updatedAt);
}
