import { findActiveStops } from "./find-active-stops";
import type { FormPage } from "./plan-form-pages";

// The index of the first visible page that holds an active stop block, or -1. A page hidden by its rules is skipped.
export function firstStopPage(pages: readonly FormPage[], hidden: ReadonlySet<string>): number {
  return pages.findIndex((page) => page.visible && findActiveStops(page.fields, hidden).length > 0);
}
