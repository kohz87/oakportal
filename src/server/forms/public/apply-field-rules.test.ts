import { describe, expect, it } from "vitest";
import { applyFieldRules, type RuleRoot } from "./apply-field-rules";
import type { RuleControl } from "./read-rule-answers";

interface Wrapper {
  getAttribute(name: string): string | null;
  hidden: boolean;
  disabled: boolean;
}

// A stand-in for the rendered form: controls for the input selector, and one wrapper per question for the rule selector.
function fakeForm(controls: RuleControl[], keys: string[]) {
  const wrappers: Wrapper[] = keys.map((key) => ({
    getAttribute: (name: string) => (name === "data-rule-key" ? key : null),
    hidden: false,
    disabled: false,
  }));
  const root: RuleRoot = {
    querySelectorAll(selector: string) {
      if (selector === "input, select, textarea") return controls;
      if (selector === "fieldset[data-rule-key]") return wrappers;
      return [];
    },
  };
  return { root, wrappers };
}

const radio = (name: string, value: string, checked: boolean): RuleControl => ({ name, type: "radio", value, checked });
const text = (name: string, value: string): RuleControl => ({ name, type: "text", value });

describe("applyFieldRules", () => {
  const dependent = { key: "dependent", type: "SHORT_TEXT", condition: { fieldKey: "controller", operator: "equals", value: "yes" } };
  const controller = { key: "controller", type: "SINGLE_CHOICE" };

  it("hides and disables a question whose controller has no answer", () => {
    const { root, wrappers } = fakeForm([radio("answer:controller", "yes", false), radio("answer:controller", "no", false)], ["dependent"]);
    applyFieldRules(root, [controller, dependent], []);
    expect(wrappers[0].hidden).toBe(true);
    expect(wrappers[0].disabled).toBe(true);
  });

  it("shows a question whose controller is answered as the rule says", () => {
    const { root, wrappers } = fakeForm([radio("answer:controller", "yes", true), radio("answer:controller", "no", false)], ["dependent"]);
    applyFieldRules(root, [controller, dependent], []);
    expect(wrappers[0].hidden).toBe(false);
    expect(wrappers[0].disabled).toBe(false);
  });

  it("uses an answer given for a question with no box, such as a hidden default, and lets a box override it", () => {
    const { root, wrappers } = fakeForm([], ["dependent"]);
    applyFieldRules(root, [controller, dependent], [], { controller: "yes" });
    expect(wrappers[0].hidden).toBe(false);
    const again = fakeForm([radio("answer:controller", "yes", false), radio("answer:controller", "no", true)], ["dependent"]);
    applyFieldRules(again.root, [controller, dependent], [], { controller: "yes" });
    expect(again.wrappers[0].hidden).toBe(true);
  });

  it("reads a checkbox list and applies contains", () => {
    const fields = [
      { key: "services", type: "MULTIPLE_CHOICE" },
      { key: "extra", type: "SHORT_TEXT", condition: { fieldKey: "services", operator: "contains", value: "Payroll" } },
    ];
    const shown = fakeForm(
      [
        { name: "answer:services", type: "checkbox", value: "Payroll", checked: true },
        { name: "answer:services", type: "checkbox", value: "Tax", checked: false },
      ],
      ["extra"],
    );
    applyFieldRules(shown.root, fields, []);
    expect(shown.wrappers[0].hidden).toBe(false);

    const hidden = fakeForm(
      [
        { name: "answer:services", type: "checkbox", value: "Payroll", checked: false },
        { name: "answer:services", type: "checkbox", value: "Tax", checked: true },
      ],
      ["extra"],
    );
    applyFieldRules(hidden.root, fields, []);
    expect(hidden.wrappers[0].hidden).toBe(true);
  });

  it("reads a disabled controller, so a question shown by it stays shown", () => {
    const disabledYes = { name: "answer:controller", type: "radio", value: "yes", checked: true, disabled: true } as RuleControl;
    const { root, wrappers } = fakeForm([disabledYes], ["dependent"]);
    applyFieldRules(root, [controller, dependent], []);
    expect(wrappers[0].hidden).toBe(false);
  });

  it("hides the question after a hidden one through the cascade", () => {
    const fields = [
      controller,
      dependent,
      { key: "third", type: "SHORT_TEXT", condition: { fieldKey: "dependent", operator: "not_empty" } },
    ];
    const { root, wrappers } = fakeForm(
      [radio("answer:controller", "no", true), text("answer:dependent", "typed"), text("answer:third", "")],
      ["dependent", "third"],
    );
    applyFieldRules(root, fields, []);
    expect(wrappers[0].hidden).toBe(true);
    expect(wrappers[1].hidden).toBe(true);
    expect(wrappers[1].disabled).toBe(true);
  });

  it("counts a kept ID number with a blank input as answered", () => {
    const fields = [
      { key: "nric", type: "SHORT_TEXT" },
      { key: "dependent", type: "SHORT_TEXT", condition: { fieldKey: "nric", operator: "not_empty" } },
    ];
    const kept = fakeForm([text("answer:nric", "")], ["dependent"]);
    applyFieldRules(kept.root, fields, ["nric"]);
    expect(kept.wrappers[0].hidden).toBe(false);

    const blank = fakeForm([text("answer:nric", "")], ["dependent"]);
    applyFieldRules(blank.root, fields, []);
    expect(blank.wrappers[0].hidden).toBe(true);
  });

  it("counts a file control with a file as answered", () => {
    const fields = [
      { key: "upload", type: "FILE_UPLOAD" },
      { key: "dependent", type: "SHORT_TEXT", condition: { fieldKey: "upload", operator: "not_empty" } },
    ];
    const withFile = fakeForm([{ name: "file:upload", type: "file", value: "", files: { length: 1 } }], ["dependent"]);
    applyFieldRules(withFile.root, fields, []);
    expect(withFile.wrappers[0].hidden).toBe(false);

    const noFile = fakeForm([{ name: "file:upload", type: "file", value: "", files: { length: 0 } }], ["dependent"]);
    applyFieldRules(noFile.root, fields, []);
    expect(noFile.wrappers[0].hidden).toBe(true);
  });

  it("returns the keys the rules hide", () => {
    const { root } = fakeForm([radio("answer:controller", "yes", false), radio("answer:controller", "no", false)], ["dependent"]);
    expect([...applyFieldRules(root, [controller, dependent], [])]).toEqual(["dependent"]);
  });

  it("uses the saved answer of a question on another page when the page has no control for it", () => {
    const { root, wrappers } = fakeForm([], ["dependent"]);
    applyFieldRules(root, [dependent], [], { controller: "yes" });
    expect(wrappers[0].hidden).toBe(false);
    const other = fakeForm([], ["dependent"]);
    applyFieldRules(other.root, [dependent], [], { controller: "no" });
    expect(other.wrappers[0].hidden).toBe(true);
  });

  it("lets what the page's own control says win over the saved answer", () => {
    const { root, wrappers } = fakeForm([radio("answer:controller", "no", true)], ["dependent"]);
    applyFieldRules(root, [controller, dependent], [], { controller: "yes" });
    expect(wrappers[0].hidden).toBe(true);
  });
});
