import { describe, expect, it } from "vitest";
import { signingProgress } from "./signing-progress";
import type { SignField, SigningAnswers } from "./signing-model";

const base = { documentId: "d1", documentName: "Share transfer.pdf", page: 1, x: 0, y: 0, width: 0.1, height: 0.1, value: "" };
const fields: SignField[] = [
  { ...base, id: "s1", type: "SIGNATURE", name: "Signature 1", required: true },
  { ...base, id: "s2", type: "SIGNATURE", name: "Signature 2", required: false },
  { ...base, id: "t1", type: "TEXT", name: "Company", required: true },
  { ...base, id: "t2", type: "TEXT", name: "Title", required: false },
  { ...base, id: "d", type: "DATE_SIGNED", name: "Date", required: true },
];

describe("signingProgress", () => {
  it("counts the fields the signer must act on: two of three done when the signature is set and the text is empty", () => {
    const answers: SigningAnswers = { fields: { s1: "on", s2: "on", t1: "", t2: "" }, signature: "data:image/png;base64,AAAA", initials: "" };
    expect(signingProgress(fields, answers)).toEqual({ done: 2, total: 3 });
  });

  it("leaves out optional text and dates", () => {
    const answers: SigningAnswers = { fields: { t1: "Kopi Lane Pte", t2: "Director" }, signature: "", initials: "" };
    expect(signingProgress(fields, answers)).toEqual({ done: 1, total: 3 });
  });
});
