import { describe, expect, it } from "vitest";
import { EMPTY_FIELD_HISTORY } from "./field-history";
import { redoFieldEdit } from "./redo-field-edit";
import { undoFieldEdit } from "./undo-field-edit";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("redoFieldEdit", () => {
  it("returns null when there is nothing to redo", () => {
    expect(redoFieldEdit(EMPTY_FIELD_HISTORY, [f("1")])).toBeNull();
  });

  it("undo then redo gives back the list and the history from before the undo", () => {
    const before = { past: [[f("0")]], future: [] };
    const current = [f("1")];
    const undone = undoFieldEdit(before, current);
    const redone = redoFieldEdit(undone!.history, undone!.fields);
    expect(redone!.fields).toEqual(current);
    expect(redone!.history).toEqual(before);
  });
});
