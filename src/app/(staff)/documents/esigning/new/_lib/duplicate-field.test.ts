import { describe, expect, it } from "vitest";
import { duplicateField } from "./duplicate-field";
import { overlappingFields } from "./overlapping-fields";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("duplicateField", () => {
  it("makes a copy with a new key just below the original, not on top of it", () => {
    const original = f("1", { label: "Sign here" });
    const copy = duplicateField(original, [original]);
    expect(copy.key).not.toBe("1");
    expect(copy.rect.x).toBeCloseTo(0.1);
    expect(copy.rect.y).toBeCloseTo(0.205);
    expect(copy).toMatchObject({ signerId: "a", kind: "SIGNATURE", label: "Sign here", page: 1 });
    expect(overlappingFields([original, copy]).size).toBe(0);
  });

  it("goes to the side when the spot below is taken, and above at the foot of the page", () => {
    const original = f("1");
    const under = f("2", { rect: { x: 0.1, y: 0.21, width: 0.2, height: 0.1 } });
    expect(duplicateField(original, [original, under]).rect.x).toBeCloseTo(0.305);
    const corner = f("3", { rect: { x: 0.8, y: 0.9, width: 0.2, height: 0.1 } });
    const copy = duplicateField(corner, [corner]);
    expect(copy.rect.y).toBeCloseTo(0.795);
    expect(overlappingFields([corner, copy]).size).toBe(0);
  });

  it("stays on the page and clear of every field when all four sides are taken", () => {
    const original = f("1", { rect: { x: 0.4, y: 0.4, width: 0.2, height: 0.1 } });
    const at = (key: string, x: number, y: number) => f(key, { rect: { x, y, width: 0.2, height: 0.1 } });
    const fields = [original, at("b", 0.4, 0.51), at("r", 0.61, 0.4), at("a", 0.4, 0.29), at("l", 0.19, 0.4)];
    const copy = duplicateField(original, fields);
    expect(overlappingFields([...fields, copy]).size).toBe(0);
    expect(copy.rect.x).toBeGreaterThanOrEqual(0);
    expect(copy.rect.x + copy.rect.width).toBeLessThanOrEqual(1);
    expect(copy.rect.y + copy.rect.height).toBeLessThanOrEqual(1);
  });

  it("still makes a copy that can be told apart when the page is full", () => {
    const full = f("1", { rect: { x: 0, y: 0, width: 1, height: 1 } });
    expect(duplicateField(full, [full]).key).not.toBe("1");
  });
});
