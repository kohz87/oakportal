import { describe, expect, it } from "vitest";
import { overlappingFields } from "./overlapping-fields";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("overlappingFields", () => {
  it("gives both keys of two fields with the same box", () => {
    expect([...overlappingFields([f("1"), f("2")])].sort()).toEqual(["1", "2"]);
  });

  it("does not count fields side by side, touching at an edge", () => {
    expect(overlappingFields([f("1"), f("2", { rect: { x: 0.3, y: 0.1, width: 0.2, height: 0.1 } })]).size).toBe(0);
  });

  it("ignores the same box on another page or in another document", () => {
    expect(overlappingFields([f("1"), f("2", { page: 2 })]).size).toBe(0);
    expect(overlappingFields([f("1"), f("2", { documentId: "d2" })]).size).toBe(0);
  });

  it("gives both keys when one box is inside another", () => {
    const inner = f("2", { rect: { x: 0.12, y: 0.12, width: 0.05, height: 0.02 } });
    expect([...overlappingFields([f("1"), inner])].sort()).toEqual(["1", "2"]);
  });
});
