import { describe, expect, it } from "vitest";
import { EMPTY_FIELD_HISTORY } from "./field-history";
import { undoFieldEdit } from "./undo-field-edit";
import type { WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("undoFieldEdit", () => {
  it("returns null when there is nothing to undo", () => {
    expect(undoFieldEdit(EMPTY_FIELD_HISTORY, [f("1")])).toBeNull();
  });

  it("steps back to the last list and keeps the current one for redo", () => {
    const step = undoFieldEdit({ past: [[]], future: [] }, [f("1")]);
    expect(step).not.toBeNull();
    expect(step!.fields).toEqual([]);
    expect(step!.history).toEqual({ past: [], future: [[f("1")]] });
  });
});
