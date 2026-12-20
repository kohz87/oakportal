import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { assertListCurrent } from "./assert-list-current";
import { assertRowsCurrent } from "./assert-rows-current";
import { mergeOptionRow } from "./merge-option-row";
import type { OptionChildRow } from "./option-row-types";

// The nested choices of one option. Each child keeps its stored value; a new child gets a fresh one among its siblings.
export function mergeChildRows(children: readonly OptionChildRow[], stored: readonly FieldChoice[], openedWith?: readonly string[]): unknown[] {
  assertRowsCurrent(children, stored);
  assertListCurrent(openedWith, stored);
  const taken = new Set(children.flatMap((child) => (child.origin !== null && stored[child.origin] ? [stored[child.origin]!.value] : [])));
  return children.map((child) => mergeOptionRow(child, child.origin === null ? undefined : stored[child.origin], taken));
}
