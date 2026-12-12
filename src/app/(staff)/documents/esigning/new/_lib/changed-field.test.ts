import { describe, expect, it } from "vitest";
import { changedField } from "./changed-field";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("changedField", () => {
  it("names an added field and its page", () => {
    expect(changedField([f("1")], [f("1"), f("2", { page: 3 })])).toEqual({ documentId: "d1", page: 3, key: "2" });
  });

  it("names a moved field", () => {
    const moved = f("1", { rect: { x: 0.5, y: 0.5, width: 0.2, height: 0.1 } });
    expect(changedField([f("1")], [moved])).toEqual({ documentId: "d1", page: 1, key: "1" });
  });

  it("names a removed field with a null key", () => {
    expect(changedField([f("1", { page: 2 })], [])).toEqual({ documentId: "d1", page: 2, key: null });
  });

  it("gives null when nothing changed", () => {
    expect(changedField([f("1")], [f("1")])).toBeNull();
  });
});
