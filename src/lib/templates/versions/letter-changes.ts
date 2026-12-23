import type { DetailChange } from "@/lib/diff/detail-change";
import { describePageLetter } from "@/lib/templates/letter/describe-page-letter";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { changeOf } from "./change-of";

// The change of the font and spacing of the whole text between two versions, or nothing. null is the default every template has.
export function letterChanges(before: PageLetter | null, after: PageLetter | null): DetailChange[] {
  return changeOf("Font of the whole text", describePageLetter(before), describePageLetter(after));
}
