import { describe, expect, it } from "vitest";
import { nextNeededField } from "./next-needed-field";
import type { SignField, SigningAnswers } from "./signing-model";

const base = { documentId: "d1", documentName: "Share transfer.pdf", page: 1, x: 0, y: 0, width: 0.1, height: 0.1, value: "" };
const none: SigningAnswers = { fields: {}, signature: "", initials: "" };
const text = (id: string, required = true): SignField => ({ ...base, id, type: "TEXT", name: id, required });
const other = (id: string, documentId: string): SignField => ({ ...text(id), documentId, documentName: documentId });

describe("nextNeededField", () => {
  it("starts from the first unfilled required field when there is no current field", () => {
    const fields = [text("a"), text("b")];
    expect(nextNeededField(fields, { ...none, fields: { a: "x" } }, null)?.id).toBe("b");
  });

  it("skips filled and optional fields", () => {
    const fields = [text("a"), text("b", false), text("c")];
    expect(nextNeededField(fields, { ...none, fields: { a: "x" } }, null)?.id).toBe("c");
  });

  it("wraps from the last document back to the first", () => {
    const fields = [other("a", "d1"), other("b", "d2")];
    expect(nextNeededField(fields, { ...none, fields: { b: "x" } }, "b")?.id).toBe("a");
  });

  it("returns the current field when it is the only one left", () => {
    const fields = [text("a"), text("b")];
    expect(nextNeededField(fields, { ...none, fields: { a: "x" } }, "b")?.id).toBe("b");
  });

  it("returns null when every needed field is done", () => {
    expect(nextNeededField([text("a")], { ...none, fields: { a: "x" } }, null)).toBeNull();
  });
});
