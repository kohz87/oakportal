import { describe, expect, it } from "vitest";
import { applyOptionRules } from "./apply-option-rules";

// A fake page: one text answer and option wrappers, each with its own input.
function fakeRoot(optionRule: string | null, ticked: boolean, answer: string) {
  const answerInput = { name: "answer:PICK", value: answer, checked: true, disabled: false, type: "text", getAttribute: () => null };
  const optionInput = { name: "answer:OPT", value: "o", checked: ticked, disabled: false, type: "radio", getAttribute: () => null };
  const wrapper = {
    hidden: false,
    getAttribute: (name: string) => (name === "data-option-rule" ? optionRule : null),
    querySelector: (selector: string) => (selector === "input" ? optionInput : null),
  };
  return {
    input: optionInput,
    wrapper,
    root: {
      querySelectorAll: (selector: string) => {
        if (selector === "[data-option-rule]") return [wrapper];
        return [answerInput, optionInput];
      },
    },
  };
}

const RULE = JSON.stringify({ fieldKey: "PICK", equals: "yes" });
const FIELDS = [{ key: "PICK", type: "SINGLE_CHOICE" }];

describe("applyOptionRules", () => {
  it("hides an option whose rule fails", () => {
    const { root, wrapper, input } = fakeRoot(RULE, false, "no");
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(true);
    expect(input.disabled).toBe(true);
  });

  it("shows it again when the answer changes", () => {
    const { root, wrapper } = fakeRoot(RULE, false, "yes");
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(false);
  });

  it("keeps a ticked option visible", () => {
    const { root, wrapper } = fakeRoot(RULE, true, "no");
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(false);
  });

  it("ignores a wrapper with bad JSON", () => {
    const { root, wrapper } = fakeRoot("{not json", false, "no");
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(false);
  });

  it("an option without a rule is untouched", () => {
    const { root, wrapper } = fakeRoot(null, false, "no");
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(false);
  });

  it("a locked option stays disabled when its rule holds again", () => {
    const { root, wrapper, input } = fakeRoot(RULE, false, "yes");
    const original = wrapper.getAttribute;
    wrapper.getAttribute = (name: string) => (name === "data-option-locked" ? "true" : original(name));
    input.disabled = true;
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(false);
    expect(input.disabled).toBe(true);
  });

  it("a ticked always-ticked option goes (unticked) when its rule fails, and returns ticked when it holds", () => {
    const { root, wrapper, input } = fakeRoot(RULE, true, "no");
    const original = wrapper.getAttribute;
    wrapper.getAttribute = (name: string) => (name === "data-option-locked" ? "true" : original(name));
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(true);
    expect(input.checked).toBe(false);
    expect(input.disabled).toBe(true);
    (root.querySelectorAll("input")[0] as { value: string }).value = "yes";
    applyOptionRules(root, FIELDS, []);
    expect(wrapper.hidden).toBe(false);
    expect(input.checked).toBe(true);
    expect(input.disabled).toBe(true);
  });
});
