import { describe, expect, it } from "vitest";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { assertChoicesMappable } from "./assert-choices-mappable";

const WITH_OTHER = readFieldOptions([{ value: "Other", label: "Other", allowTextInput: true }, "Plain"]);

describe("assertChoicesMappable", () => {
  it("refuses an Other box on a single choice that fills in a record", () => {
    expect(() => assertChoicesMappable(WITH_OTHER, "SINGLE_CHOICE")).toThrow("cannot have an Other box");
  });
  it("lets a dropdown map: it never shows the Other box, and the builder cannot remove it", () => {
    expect(() => assertChoicesMappable(WITH_OTHER, "DROPDOWN")).not.toThrow();
  });
  it("still refuses a code that differs from its wording, on a dropdown too", () => {
    expect(() => assertChoicesMappable(readFieldOptions([{ value: "SG", label: "Singaporean" }]), "DROPDOWN")).toThrow("save different text");
  });
});
