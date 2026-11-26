import { describe, expect, it } from "vitest";
import { parameterDraftFromStored } from "./parameter-draft-from-stored";
import { parameterToDefinition } from "./parameter-to-definition";

describe("parameter drafts", () => {
  it("reads choice options from the validation JSON and writes them back", () => {
    const draft = parameterDraftFromStored({
      key: "basis", label: "Basis", type: "ENUM", isRequired: true, helpText: null,
      validation: { options: ["Gross", "Net"] },
    });
    expect(draft).toMatchObject({ type: "ENUM", required: true, description: "", options: "Gross, Net" });
    expect(parameterToDefinition(draft)).toEqual({
      key: "basis", label: "Basis", type: "ENUM", required: true, description: null, options: ["Gross", "Net"],
    });
  });
  it("drops options for non-choice types", () => {
    const definition = parameterToDefinition({ key: "n", label: "N", type: "INTEGER", required: false, description: "", options: "a" });
    expect(definition).not.toHaveProperty("options");
  });
});
