import { describe, expect, it } from "vitest";
import { changeFieldKind } from "./change-field-kind";
import type { WizardField } from "./wizard-types";

const field: WizardField = { key: "f", documentId: "d", page: 1, signerId: "r", kind: "DATE_SIGNED", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.05 }, required: false, label: "Date signed" };

describe("changeFieldKind", () => {
  it("makes the field required again and drops a name that only said the old type", () => {
    expect(changeFieldKind(field, "CHECKBOX")).toMatchObject({ kind: "CHECKBOX", required: true, label: "" });
  });
  it("keeps a name the sender wrote", () => {
    expect(changeFieldKind({ ...field, label: "Completion date" }, "TEXT").label).toBe("Completion date");
  });
});
