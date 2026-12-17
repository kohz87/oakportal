import { describe, expect, it } from "vitest";
import { donePages } from "./done-pages";
import type { SignField, SigningAnswers } from "./signing-model";

const field = (id: string, page: number, type: SignField["type"], required = true): SignField => ({
  id, documentId: "d1", documentName: "Made-up.pdf", type, page, x: 0, y: 0, width: 0.1, height: 0.05, name: id, required, value: "",
});
const fields = [field("sig", 1, "SIGNATURE"), field("note", 1, "TEXT", false), field("extra", 2, "TEXT", false), field("date", 3, "DATE_SIGNED")];
const empty: SigningAnswers = { fields: {}, signature: "", initials: "" };

describe("donePages", () => {
  it("counts a page once everything that must be filled there is filled", () => {
    expect(donePages(fields, empty)).toEqual([3]);
    const signature = "data:image/png;base64,AAAA";
    expect(donePages(fields, { ...empty, signature })).toEqual([3]);
    expect(donePages(fields, { ...empty, signature, fields: { sig: "on" } })).toEqual([1, 3]);
  });

  it("waits for the optional box on a page that has nothing else", () => {
    expect(donePages(fields, { ...empty, fields: { extra: "typed" } })).toEqual([2, 3]);
  });
});
