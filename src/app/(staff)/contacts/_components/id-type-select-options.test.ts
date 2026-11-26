import { describe, expect, it } from "vitest";
import { idTypeSelectOptions } from "./id-type-select-options";

describe("idTypeSelectOptions", () => {
  it("offers the usual list when creating", () => {
    expect(idTypeSelectOptions("INDIVIDUAL", null).map((o) => (typeof o === "string" ? o : o.value))).toEqual([
      "NRIC",
      "FIN",
      "PASSPORT",
    ]);
  });

  it("keeps a stored type the list does not offer", () => {
    const values = idTypeSelectOptions("INDIVIDUAL", { storedType: "OTHER" }).map((o) => (typeof o === "string" ? o : o.value));
    expect(values[0]).toBe("OTHER");
  });

  it("adds a blank choice when no ID type is stored", () => {
    const first = idTypeSelectOptions("CORPORATE", { storedType: null })[0];
    expect(first).toEqual({ value: "", label: "Not recorded" });
  });
});
