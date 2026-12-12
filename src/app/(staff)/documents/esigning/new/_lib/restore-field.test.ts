import { describe, expect, it } from "vitest";
import { removeField } from "./remove-field";
import { restoreField } from "./restore-field";
import type { WizardField } from "./wizard-types";

const make = (key: string): WizardField => ({
  key,
  documentId: "d1",
  page: 1,
  signerId: "s1",
  required: true,
  label: "",
  kind: "SIGNATURE",
  rect: { x: 0.1, y: 0.1, width: 0.3, height: 0.07 },
});

describe("restoreField", () => {
  const fields = [make("a"), make("b"), make("c")];

  it("puts a deleted field back in its old place", () => {
    const removed = fields[1]!;
    expect(restoreField(removeField(fields, "b"), removed, 1).map((f) => f.key)).toEqual(["a", "b", "c"]);
  });

  it("puts it at the end when the list has shrunk", () => {
    expect(restoreField([make("a")], make("z"), 5).map((f) => f.key)).toEqual(["a", "z"]);
  });

  it("does not add the same field twice", () => {
    expect(restoreField(fields, make("a"), 0)).toHaveLength(3);
  });
});
