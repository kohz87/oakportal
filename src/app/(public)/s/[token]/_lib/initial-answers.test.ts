import { describe, expect, it } from "vitest";
import { initialAnswers } from "./initial-answers";
import type { SignDocument, SignField } from "./signing-model";

const base = { documentId: "d1", documentName: "Share transfer.pdf", page: 1, x: 0, y: 0, width: 0.1, height: 0.1, required: true, name: "n" };
const field = (over: Partial<SignField>): SignField => ({ ...base, id: "f", type: "TEXT", value: "", ...over });

describe("initialAnswers", () => {
  it("starts text, tick and name answers from their saved values, and starts picture boxes unapplied, and leaves pictures and dates out", () => {
    const documents: SignDocument[] = [
      {
        id: "d1",
        name: "Share transfer.pdf",
        pageCount: 1,
        fileUrl: "/u",
        fields: [
          field({ id: "t", type: "TEXT", value: "Kopi Lane" }),
          field({ id: "c", type: "CHECKBOX", value: "on" }),
          field({ id: "s", type: "SIGNATURE" }),
          field({ id: "i", type: "INITIALS" }),
          field({ id: "d", type: "DATE_SIGNED", value: "12 Dec 2026" }),
        ],
      },
    ];
    expect(initialAnswers(documents)).toEqual({ fields: { t: "Kopi Lane", c: "on", s: "", i: "" }, signature: "", initials: "" });
  });
});
