import { describe, expect, it } from "vitest";
import { dropIdNumberLink } from "./drop-id-number-link";
import { repeatDropdownOptions } from "./repeat-dropdown-options";

const validation = { optionsFromRepeatFieldKey: "dn", optionsFromRepeatFieldIdKey: "nric" };
const answers = { dn: ["Ann", "Bo"], nric: ["S1234567D", "S0000001I"] };

describe("dropIdNumberLink", () => {
  it("offers people by place when the linked question is an ID number", () => {
    const rules = dropIdNumberLink(validation, [{ key: "nric", isIdNumber: true }]);
    expect(repeatDropdownOptions(rules, answers)).toEqual([{ value: "new-person:0", label: "Ann" }, { value: "new-person:1", label: "Bo" }]);
  });
  it("keeps the link to any other question (a record ID)", () => {
    const rules = dropIdNumberLink(validation, [{ key: "nric", isIdNumber: false }]);
    expect(repeatDropdownOptions(rules, answers)?.map((option) => option.value)).toEqual(["S1234567D", "S0000001I"]);
  });
});
