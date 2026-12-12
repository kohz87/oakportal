import { describe, expect, it } from "vitest";
import { copyFieldToAllPages } from "./copy-field-to-all-pages";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("copyFieldToAllPages", () => {
  it("copies the field to every other page with new keys and the same place", () => {
    const field = f("1");
    const copies = copyFieldToAllPages([field], field, 3);
    expect(copies.map((copy) => copy.page)).toEqual([2, 3]);
    expect(new Set(copies.map((copy) => copy.key)).size).toBe(2);
    expect(copies.every((copy) => copy.key !== "1")).toBe(true);
    expect(copies[0].rect).toEqual(field.rect);
  });

  it("skips a page that already has the same field in the same place", () => {
    const field = f("1");
    const existing = f("2", { page: 2 });
    expect(copyFieldToAllPages([field, existing], field, 3).map((copy) => copy.page)).toEqual([3]);
  });

  it("makes no copies for a one-page document", () => {
    expect(copyFieldToAllPages([f("1")], f("1"), 1)).toEqual([]);
  });
});
