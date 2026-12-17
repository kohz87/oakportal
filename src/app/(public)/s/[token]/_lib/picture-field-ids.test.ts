import { describe, expect, it } from "vitest";
import type { SignDocument, SignField } from "./signing-model";
import { pictureFieldIds } from "./picture-field-ids";

describe("pictureFieldIds", () => {
  it("collects the signature and initials boxes across documents, in order", () => {
    const field = (id: string, type: string): SignField => ({
      id,
      documentId: "ZZ UX TEST doc",
      documentName: "ZZ UX TEST.pdf",
      type,
      page: 1,
      x: 0.1,
      y: 0.1,
      width: 0.2,
      height: 0.05,
      name: "ZZ UX TEST field",
      required: true,
      value: "",
    });
    const documents: SignDocument[] = [
      { id: "d1", name: "ZZ UX TEST one.pdf", pageCount: 1, fileUrl: "/x", fields: [field("s1", "SIGNATURE"), field("i1", "INITIALS"), field("t1", "TEXT")] },
      { id: "d2", name: "ZZ UX TEST two.pdf", pageCount: 1, fileUrl: "/y", fields: [field("s2", "SIGNATURE")] },
    ];
    expect(pictureFieldIds(documents)).toEqual({ signature: ["s1", "s2"], initials: ["i1"] });
  });

  it("gives two empty lists when there are no documents", () => {
    expect(pictureFieldIds([])).toEqual({ signature: [], initials: [] });
  });
});
