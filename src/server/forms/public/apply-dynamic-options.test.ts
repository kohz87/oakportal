import { describe, expect, it } from "vitest";
import type { DynamicRoot, DynamicSelect } from "./apply-dynamic-options";
import { applyDynamicOptions } from "./apply-dynamic-options";
import type { RuleControl } from "./read-rule-answers";

interface Option {
  value: string;
  label: string;
}

// A select with the options it was given, and a root that answers the two queries the function makes.
function fakeForm(controls: RuleControl[], selectValue: string) {
  const select = {
    value: selectValue,
    dataset: {} as Record<string, string | undefined>,
    options: [] as Option[],
    replaceChildren(...nodes: unknown[]) {
      select.options = (nodes as Option[]).map((node) => ({ value: node.value, label: node.label }));
    },
  } as DynamicSelect & { options: Option[] };
  const root: DynamicRoot = {
    querySelectorAll: (selector: string) => (selector === "input, select, textarea" ? controls : []),
    querySelector: (selector: string) => (selector === 'select[name="answer:role"]' ? select : null),
    createOption: (value: string, label: string) => ({ value, label }),
  };
  return { root, select };
}

const dropdown = { key: "role", validation: { optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "personId" } };
const text = (name: string, value: string): RuleControl => ({ name, type: "text", value });

describe("applyDynamicOptions", () => {
  it("offers the typed names in order, after Choose one", () => {
    const { root, select } = fakeForm([text("answer:name#0", "Ann"), text("answer:name#1", "Bo")], "");
    applyDynamicOptions(root, [dropdown]);
    expect(select.options.map((option) => option.label)).toEqual(["Choose one", "Ann", "Bo"]);
  });

  it("resets the selection when its name is removed", () => {
    const { root, select } = fakeForm([text("answer:name#0", "Ann")], "new-person:1");
    applyDynamicOptions(root, [dropdown]);
    expect(select.value).toBe("");
  });

  it("leaves out a blank name", () => {
    const { root, select } = fakeForm([text("answer:name#0", ""), text("answer:name#1", "Bo")], "");
    applyDynamicOptions(root, [dropdown]);
    expect(select.options.map((option) => option.label)).toEqual(["Choose one", "Bo"]);
  });

  it("brings the choice back when the name that was cleared while retyping is typed again", () => {
    const controls = [text("answer:name#0", "Ann"), text("answer:name#1", "Bo")];
    const { root, select } = fakeForm(controls, "new-person:1");
    controls[1] = text("answer:name#1", "");
    applyDynamicOptions(root, [dropdown]);
    expect(select.value).toBe("");
    controls[1] = text("answer:name#1", "Bob");
    applyDynamicOptions(root, [dropdown]);
    expect(select.value).toBe("new-person:1");
  });
});
