import { expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { withPatternFields } from "./with-pattern-fields";

const field = (key: string) => ({ type: "oakField", attrs: { key } });
const pattern = { type: "oakSection", attrs: { ...newSectionAttrs("who", "ZZ", "on"), repeat: "officers" }, content: [{ type: "paragraph", content: [field("officer.name"), field("officer.role")] }] } as never;

// Regression: the blank role of somebody from the contacts was the company's, so they passed for somebody the company lists and nothing was asked about them.
it("a detail the record does not hold is a blank of the record the others came from", () => {
  for (const source of ["contact", "company"] as const) {
    const person = withPatternFields({ key: "contact:c", idKey: null, fields: { name: { value: "ZZ C", source } } }, [pattern]);
    expect(person.fields.role).toEqual({ value: "", source });
  }
});
