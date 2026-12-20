import { describe, expect, it } from "vitest";
import { readReferencedAnswers } from "./read-referenced-answers";

const controls = (items: Record<string, unknown>) => ({ namedItem: (name: string) => items[name] ?? null });
const wrapper = (disabled: boolean) => ({ closest: () => ({ disabled }) });

describe("readReferencedAnswers", () => {
  it("reads a box and a ticked radio group", () => {
    const radios = { value: "yes", item: () => wrapper(false) };
    const got = readReferencedAnswers(controls({ "answer:a": { value: "2026-01-02", ...wrapper(false) }, "answer:b": radios }), ["a", "b"]);
    expect(got).toEqual({ a: "2026-01-02", b: "yes" });
  });

  it("skips a box whose question a rule has hidden, so its old answer is not used", () => {
    expect(readReferencedAnswers(controls({ "answer:a": { value: "2026-01-02", ...wrapper(true) } }), ["a"])).toEqual({});
  });

  it("skips a radio group whose question is hidden", () => {
    const radios = { value: "yes", item: () => wrapper(true) };
    expect(readReferencedAnswers(controls({ "answer:b": radios }), ["b"])).toEqual({});
  });

  it("skips a hidden dropdown, whose own first option is not the thing to ask", () => {
    const select = { value: "a", options: [{}], item: () => ({ closest: () => ({ disabled: false }) }), ...wrapper(true) };
    expect(readReferencedAnswers(controls({ "answer:s": select }), ["s"])).toEqual({});
  });

  it("still reads a read-only choice that is switched off itself but is not hidden", () => {
    const radios = { value: "yes", item: () => ({ disabled: true, closest: () => ({ disabled: false }) }) };
    expect(readReferencedAnswers(controls({ "answer:b": radios }), ["b"])).toEqual({ b: "yes" });
  });

  it("skips a missing control", () => {
    expect(readReferencedAnswers(controls({}), ["a"])).toEqual({});
  });
});
