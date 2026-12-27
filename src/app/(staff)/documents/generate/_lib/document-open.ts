import { findBlanks } from "@/lib/live-doc/find-blanks";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { openPoints, type OpenPoints } from "@/lib/live-doc/open-points";
import type { DocumentAt } from "./document-at";
import { documentProblems } from "./document-problems";
import { documentStops } from "./document-stops";
import type { OpenedCompany } from "./setup-types";
import { textCodes } from "./text-codes";
import type { WizardState } from "./wizard-types";

const counted = new WeakMap<LiveDocument, { told: string; points: OpenPoints }>();

// What is still open in one document of the batch, for whatever on the page says so: its tab, the pills, the company list, Next blank, the bar beside Generate and the seals all ask here. What its text tells
// (openPoints, which the server asks before it finalises) and, first among its needs, what is wrong with its answers or keeps it from being made, each once. Null while it is not known. Its text is looked
// through once for each state of it, because every document is asked about at each letter.
export function documentOpen(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany | undefined, at: DocumentAt): OpenPoints | null {
  if (!company) return null;
  const one = company.documents.find(({ templateId }) => templateId === at.templateId);
  const told = [...Object.values(documentProblems(state, company, at)), ...documentStops(company, at.templateId)];
  if (!one) return told.length > 0 ? { blanks: 0, deadRefs: 0, needs: [...new Set(told)] } : null;
  const known = counted.get(one.live);
  const key = told.join("\n");
  if (known?.told === key) return known.points;
  // The text of a Word file is not here: only its questions are.
  const inText = one.word ? { blanks: findBlanks(one.live).length, deadRefs: 0, needs: [] } : openPoints(one.live, told);
  const points = { ...inText, needs: [...new Set([...told, ...inText.needs, ...(one.word ? [] : textCodes(one.live.doc))])] };
  counted.set(one.live, { told: key, points });
  return points;
}
