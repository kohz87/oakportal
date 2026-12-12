import { describe, expect, it } from "vitest";
import { draftFormBody } from "./draft-form-body";
import type { SigningAnswers } from "./signing-model";

const PNG = "data:image/png;base64,AAAA";
const saved: SigningAnswers = { fields: { f1: "a" }, signature: PNG, initials: "" };

describe("draftFormBody", () => {
  it("leaves out a picture that is unchanged", () => {
    const body = draftFormBody({ ...saved, fields: { f1: "b" } }, saved, 2);
    expect(body.get("revision")).toBe("2");
    expect(body.get("field-f1")).toBe("b");
    expect(body.has("signature")).toBe(false);
    expect(body.has("initials")).toBe(false);
  });

  it("includes a new picture", () => {
    const body = draftFormBody({ ...saved, initials: PNG }, saved, 3);
    expect(body.get("initials")).toBe(PNG);
    expect(body.has("signature")).toBe(false);
  });

  it("sends a removed picture as an empty value", () => {
    const body = draftFormBody({ ...saved, signature: "" }, saved, 4);
    expect(body.get("signature")).toBe("");
  });

  // The other answers may be newer on the server than on this page, so they are not sent at all.
  it("sends only the text answers changed here", () => {
    const stored: SigningAnswers = { fields: { f1: "a", f2: "b" }, signature: "", initials: "" };
    const body = draftFormBody({ ...stored, fields: { f1: "a", f2: "c" } }, stored, 5);
    expect([...body.keys()]).toEqual(["revision", "field-f2"]);
  });

  it("sends again what a failed save carried, even when it was changed back", () => {
    const body = draftFormBody(saved, saved, 6, ["field-f1", "signature"]);
    expect(body.get("field-f1")).toBe("a");
    expect(body.get("signature")).toBe(PNG);
  });
});
