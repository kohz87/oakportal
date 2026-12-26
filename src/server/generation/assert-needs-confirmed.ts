import type { OpenPoints } from "@/lib/live-doc/open-points";
import { NotCompleteError } from "./not-complete-error";

// What a person may mean so (a list with nobody in it, a resolution without words) does not stop a document from being finalised, but never goes unsaid: each has to be among what they were shown and confirmed.
export function assertNeedsConfirmed(title: string, { needs }: OpenPoints, confirmed: readonly string[]): void {
  if (needs.some((need) => !confirmed.includes(need))) throw new NotCompleteError(title, needs);
}
