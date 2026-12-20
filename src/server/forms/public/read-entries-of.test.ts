import { describe, expect, it } from "vitest";
import { readEntriesOf } from "./read-entries-of";
import type { RuleControl } from "./read-rule-answers";

const radio = (entry: number, value: string, checked: boolean): RuleControl => ({ name: `answer:kind#${entry}`, type: "radio", value, checked });

describe("readEntriesOf", () => {
  it("reads only the ticked radio of each entry", () => {
    const controls = [radio(0, "Individual", true), radio(0, "Corporate", false), radio(1, "Individual", false), radio(1, "Corporate", true)];
    expect(readEntriesOf(controls, "kind")).toEqual(["Individual", "Corporate"]);
  });

  it("reads only a ticked checkbox and leaves an entry with nothing ticked blank", () => {
    const controls: RuleControl[] = [
      { name: "answer:tags#0", type: "checkbox", value: "A", checked: false },
      { name: "answer:tags#1", type: "checkbox", value: "B", checked: true },
    ];
    expect(readEntriesOf(controls, "tags")).toEqual(["", "B"]);
  });

  it("leaves out a disabled control, also one a disabled fieldset disables", () => {
    const controls: RuleControl[] = [
      { name: "answer:name#0", type: "text", value: "Ann", disabled: false },
      { name: "answer:name#1", type: "text", value: "Hidden", disabled: true },
      { name: "answer:name#2", type: "text", value: "Cy", disabled: false, matches: (selector) => selector === ":disabled" },
    ];
    expect(readEntriesOf(controls, "name")).toEqual(["Ann"]);
  });
});
