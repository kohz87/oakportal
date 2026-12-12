import { describe, expect, it } from "vitest";
import { EMPTY_FIELD_HISTORY, FIELD_HISTORY_LIMIT, type FieldHistory } from "./field-history";
import { recordFieldEdit } from "./record-field-edit";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("recordFieldEdit", () => {
  it("puts the list as it was on the undo list", () => {
    expect(recordFieldEdit(EMPTY_FIELD_HISTORY, [], [f("1")])).toEqual({ past: [[]], future: [] });
  });

  it("returns the same history when nothing changed", () => {
    const history: FieldHistory = { past: [], future: [] };
    expect(recordFieldEdit(history, [f("1")], [f("1")])).toBe(history);
  });

  it("clears the redo list when a new edit is made", () => {
    const history: FieldHistory = { past: [], future: [[f("1")]] };
    expect(recordFieldEdit(history, [], [f("2")]).future).toEqual([]);
  });

  it("keeps at most the limit of edits", () => {
    let history = EMPTY_FIELD_HISTORY;
    for (let i = 0; i < FIELD_HISTORY_LIMIT + 5; i++) history = recordFieldEdit(history, [f(String(i))], []);
    expect(history.past.length).toBe(FIELD_HISTORY_LIMIT);
  });
});
