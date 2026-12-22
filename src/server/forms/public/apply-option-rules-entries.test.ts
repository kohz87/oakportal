import { describe, expect, it } from "vitest";
import { applyOptionRules } from "./apply-option-rules";
import { isOptionShown } from "../choices/is-option-shown";
import { parseOptionRule } from "./parse-option-rule";
import { entryContext } from "../repeat/entry-context";
import { readRepeatSections } from "../repeat/read-repeat-sections";

// Two people in a repeating section: "This is" (KIND#n, radios) and Roles (ROLE#n, one wrapper per role, only Director has a rule).
const FIELDS = [
  { key: "START", type: "PAGE_BREAK", inputType: "repeat_start" },
  { key: "KIND", type: "SINGLE_CHOICE" },
  { key: "ROLE", type: "MULTIPLE_CHOICE" },
  { key: "END", type: "PAGE_BREAK", inputType: "repeat_end" },
];
const RULE = JSON.stringify({ fieldKey: "KIND", operator: "equals", value: "individual" });

function page(kinds: string[], ticked: boolean[] = []) {
  const controls = kinds.flatMap((kind, entry) => [
    { name: "answer:KIND#" + entry, type: "radio", value: "individual", checked: kind === "individual", disabled: false },
    { name: "answer:KIND#" + entry, type: "radio", value: "company", checked: kind === "company", disabled: false },
  ]);
  const wrappers = kinds.map((_, entry) => {
    const input = { name: "answer:ROLE#" + entry, type: "checkbox", value: "director", checked: ticked[entry] ?? false, disabled: false };
    controls.push(input as never);
    return {
      input,
      hidden: false,
      getAttribute: (name: string) => (name === "data-option-rule" ? RULE : null),
      querySelector: (selector: string) => (selector === "input" ? input : null),
    };
  });
  const root = { querySelectorAll: (selector: string) => (selector === "[data-option-rule]" ? wrappers : controls) };
  return { root, wrappers };
}

describe("applyOptionRules inside a repeating section", () => {
  it("shows a role to an individual", () => {
    const { root, wrappers } = page(["individual"]);
    applyOptionRules(root, FIELDS, []);
    expect(wrappers[0].hidden).toBe(false);
  });

  it("judges each person on their own answer", () => {
    const { root, wrappers } = page(["individual", "company"]);
    applyOptionRules(root, FIELDS, []);
    expect(wrappers.map((wrapper) => wrapper.hidden)).toEqual([false, true]);
  });

  it("hides the role again when the person becomes a company, unless it is ticked", () => {
    const { root, wrappers } = page(["company", "company"], [false, true]);
    applyOptionRules(root, FIELDS, []);
    expect(wrappers.map((wrapper) => wrapper.hidden)).toEqual([true, false]);
  });
});

// Two repeating sections: the choice of the second reads KIND of the first, so it is judged on the second section's entry only.
describe("applyOptionRules with a rule that reads another section", () => {
  const TWO = [
    { key: "S1", type: "PAGE_BREAK", inputType: "repeat_start" }, { key: "KIND", type: "SINGLE_CHOICE" }, { key: "E1", type: "PAGE_BREAK", inputType: "repeat_end" },
    { key: "S2", type: "PAGE_BREAK", inputType: "repeat_start" }, { key: "ROLE2", type: "MULTIPLE_CHOICE" }, { key: "E2", type: "PAGE_BREAK", inputType: "repeat_end" },
  ];
  // The plain shape tolerates a list, so the server shows the choice to person 2 because person 1 of the first section is an individual.
  const LISTED = JSON.stringify({ fieldKey: "KIND", equals: "individual" });
  it("gives the browser the same answer as the server", () => {
    const kinds = ["individual", "company"];
    const controls = kinds.flatMap((kind, entry) => [{ name: "answer:KIND#" + entry, type: "radio", value: kind, checked: true, disabled: false }]);
    const input = { name: "answer:ROLE2#1", type: "checkbox", value: "director", checked: false, disabled: false };
    controls.push(input as never);
    const wrapper = {
      hidden: false,
      getAttribute: (name: string) => (name === "data-option-rule" ? LISTED : null),
      querySelector: (selector: string) => (selector === "input" ? input : null),
    };
    const root = { querySelectorAll: (selector: string) => (selector === "[data-option-rule]" ? [wrapper] : controls) };
    applyOptionRules(root, TWO, []);
    const rule = parseOptionRule(LISTED)!;
    const second = readRepeatSections(TWO)[1];
    const server = isOptionShown(rule, entryContext(second, { KIND: kinds }, 1), TWO);
    expect(server).toBe(true);
    expect(wrapper.hidden).toBe(false);
  });
});
