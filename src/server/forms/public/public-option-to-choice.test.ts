import { describe, expect, it } from "vitest";
import { publicOption } from "../../../../tests/helpers/public-option";
import { publicOptionToChoice } from "./public-option-to-choice";

describe("publicOptionToChoice", () => {
  it("carries the keys the checks read, nested choices included, and no stored entry", () => {
    const child = publicOption("c1", "Child", { other: { label: "Say", placeholder: null } });
    const choice = publicOptionToChoice(publicOption("p", "Parent", { requiredSelected: true, childMode: "single", children: [child], condition: { fieldKey: "x", equals: "y" } }));
    expect(choice).toMatchObject({ value: "p", label: "Parent", requiredSelected: true, childSelectionMode: "single", condition: { fieldKey: "x", equals: "y" }, stored: null });
    expect(choice.childOptions[0]).toMatchObject({ value: "c1", allowTextInput: true, textInputLabel: "Say" });
  });
});
