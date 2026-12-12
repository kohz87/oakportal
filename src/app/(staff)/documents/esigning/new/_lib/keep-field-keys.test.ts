import { describe, expect, it } from "vitest";
import { keepFieldKeys } from "./keep-field-keys";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("keepFieldKeys", () => {
  const other = { x: 0.5, y: 0.5, width: 0.2, height: 0.1 };

  it("gives back the same list when the saved one only has new keys and another order", () => {
    const previous = [f("local-1"), f("local-2", { rect: other })];
    expect(keepFieldKeys(previous, [f("db-2", { rect: other }), f("db-1")])).toEqual(previous);
  });

  it("knows a field whose name the server trimmed", () => {
    const previous = [f("local-1", { label: " Sign here " })];
    expect(keepFieldKeys(previous, [f("db-1", { label: "Sign here" })])).toEqual(previous);
  });

  it("adds the new fields at the end and drops those that are gone", () => {
    const next = keepFieldKeys([f("local-1"), f("local-2", { rect: other })], [f("db-3", { page: 2 }), f("db-1")]);
    expect(next.map((field) => field.key)).toEqual(["local-1", "db-3"]);
  });

  it("does not match a changed field, and matches each saved field once", () => {
    expect(keepFieldKeys([f("local-1")], [f("db-1", { signerId: "b" })]).map((field) => field.key)).toEqual(["db-1"]);
    expect(keepFieldKeys([f("local-1"), f("local-2")], [f("db-1")]).map((field) => field.key)).toEqual(["local-1"]);
  });
});
