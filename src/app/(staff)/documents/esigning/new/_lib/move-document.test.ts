import { describe, expect, it } from "vitest";
import { moveDocument } from "./move-document";
import type { WizardDocument } from "./wizard-types";

function docs(...names: string[]): WizardDocument[] {
  return names.map((name, i) => ({
    envelopeDocumentId: "ed" + i,
    name,
    pageCount: 1, hash: "zz",
    sourceLabel: "Upload",
    sourceId: null,
    visibility: "EVERYONE",
    companyId: null,
  }));
}
const names = (list: WizardDocument[]) => list.map((d) => d.name);

describe("moveDocument", () => {
  it("moves a document one place earlier and later", () => {
    expect(names(moveDocument(docs("A", "B", "C"), 1, 0))).toEqual(["B", "A", "C"]);
    expect(names(moveDocument(docs("A", "B", "C"), 0, 1))).toEqual(["B", "A", "C"]);
  });

  it("moves a document over several places, both ways", () => {
    expect(names(moveDocument(docs("A", "B", "C", "D"), 0, 3))).toEqual(["B", "C", "D", "A"]);
    expect(names(moveDocument(docs("A", "B", "C", "D"), 3, 1))).toEqual(["A", "D", "B", "C"]);
  });

  it("keeps the order when a position is out of range or the same", () => {
    const list = docs("A", "B", "C");
    expect(names(moveDocument(list, 0, 0))).toEqual(["A", "B", "C"]);
    expect(names(moveDocument(list, 0, 3))).toEqual(["A", "B", "C"]);
    expect(names(moveDocument(list, -1, 1))).toEqual(["A", "B", "C"]);
    expect(names(moveDocument(list, 1, 1.5))).toEqual(["A", "B", "C"]);
  });

  it("does not change the list it was given", () => {
    const list = docs("A", "B", "C");
    moveDocument(list, 0, 2);
    expect(names(list)).toEqual(["A", "B", "C"]);
  });
});
