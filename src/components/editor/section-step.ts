import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, TextSelection, type Transaction } from "@tiptap/pm/state";
import { linkLines } from "./link-lines";
import { ownLineIn } from "./own-line-in";
import { pieceRanges } from "./piece-ranges";
import { SECTION_VIEW } from "./section-view";

// Finishes a change made from the list of sections: one undo takes back all of it and nothing else, and chosen is chosen after it. The cursor goes to the first line of that section that can be
// typed in; it never stays in wording of the library, or in a section that has left the paper.
export function sectionStep(tr: Transaction, chosen: string | null): Transaction {
  const pieces = pieceRanges(tr.doc);
  const isOf = (one: (typeof pieces)[number] | undefined, id: string) => one?.attrs?.id === id || one?.attrs?.partOf === id;
  const isShown = (one: (typeof pieces)[number]) => one.attrs?.use !== "off" || (chosen !== null && isOf(one, chosen));
  const at = tr.selection.from;
  const now = pieces.find((one) => at < one.to);
  // The cursor stays where it is in the chosen section, also under its heading.
  const wanted = chosen === null ? undefined : isOf(now, chosen) ? now : pieces.find((one) => one.attrs?.id === chosen);
  const isLost = !now || !isShown(now) || linkLines(tr.doc).some(({ from, to }) => at >= from && at <= to);
  const places = wanted && wanted !== now ? [wanted] : isLost ? pieces.filter(isShown) : [];
  const line = places.map((one) => ownLineIn(tr.doc, one)).find((one) => one !== null);
  if (line !== undefined && line !== null) tr.setSelection(TextSelection.near(tr.doc.resolve(line + 1)));
  // Nothing of the chosen one can be typed in: a block that is selected elsewhere is let go, so that its settings leave the screen.
  else if (wanted && wanted !== now && tr.selection instanceof NodeSelection) tr.setSelection(TextSelection.near(tr.selection.$from, -1));
  return (tr.docChanged ? closeHistory(tr) : tr).setMeta(SECTION_VIEW, { chosen });
}
