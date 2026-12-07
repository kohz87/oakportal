import { describe, expect, it } from "vitest";
import { isAppTsx } from "./is-app-tsx";
import { noAriaLabelOnPlain } from "./no-aria-label-on-plain";
import { scanRule } from "./scan-rule";

const run = (body: string) => noAriaLabelOnPlain("src/x/Thing.tsx", "export const X = () => (" + body + ");");

describe("no aria-label on a plain element", () => {
  it("catches a span or div with an aria-label and no role", () => {
    expect(run('<span aria-label="3 tasks">3</span>')[0].message).toContain("no role");
    expect(run('<div className="x" aria-label={"Page " + n} />')).toHaveLength(1);
  });
  it("accepts a role, hidden text, and other elements", () => {
    expect(run('<div role="group" aria-label="Stage" />')).toEqual([]);
    expect(run('<span><span aria-hidden="true">3</span><span className="sr-only"> 3 tasks</span></span>')).toEqual([]);
    expect(run('<button aria-label="Close" />')).toEqual([]);
  });
  it("is clean on every file today", () => {
    expect(scanRule(noAriaLabelOnPlain, ["src"], isAppTsx)).toEqual([]);
  });
});
