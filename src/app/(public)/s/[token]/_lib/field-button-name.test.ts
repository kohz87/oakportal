import { describe, expect, it } from "vitest";
import { fieldButtonName } from "./field-button-name";
import type { SignField, SigningAnswers } from "./signing-model";

const none: SigningAnswers = { fields: {}, signature: "", initials: "" };
const field = (over: Partial<SignField>): SignField => ({
  id: "f",
  documentId: "d1",
  documentName: "Share transfer.pdf",
  type: "TEXT",
  page: 1,
  x: 0,
  y: 0,
  width: 0.1,
  height: 0.1,
  name: "Company",
  required: true,
  value: "",
  ...over,
});

describe("fieldButtonName", () => {
  it("names an unfilled required signature with its state and place", () => {
    expect(fieldButtonName(field({ type: "SIGNATURE", name: "Signature" }), none)).toBe(
      "Sign here: Signature, required, page 1 of Share transfer.pdf",
    );
  });

  it("says a signed signature or initials box is filled and can be changed", () => {
    const picture = "data:image/png;base64,AAAA";
    const answers = { signature: picture, initials: picture, fields: { f: "on" } };
    expect(fieldButtonName(field({ type: "SIGNATURE", name: "Signature" }), answers)).toBe(
      "Sign here: Signature, filled, can be changed, page 1 of Share transfer.pdf",
    );
    expect(fieldButtonName(field({ type: "INITIALS", name: "Initials" }), answers)).toContain("Initials, filled, can be changed,");
    expect(fieldButtonName(field({}), { ...none, fields: { f: "typed" } })).toContain("Company, filled, page 1");
  });

  it("says optional for an optional text field", () => {
    expect(fieldButtonName(field({ required: false }), none)).toBe("Fill in: Company, optional, page 1 of Share transfer.pdf");
  });

  it("reads a date with its value and says it was filled in for the signer", () => {
    expect(fieldButtonName(field({ type: "DATE_SIGNED", name: "Date", value: "12 Dec 2026" }), none)).toBe(
      "Date signed: 12 Dec 2026, filled in for you, page 1 of Share transfer.pdf",
    );
  });
});
