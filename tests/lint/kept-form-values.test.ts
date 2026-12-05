import { describe, expect, it } from "vitest";
import { isAppTsx } from "./is-app-tsx";
import { keptFormValues } from "./kept-form-values";
import { scanRule } from "./scan-rule";

const run = (body: string) => keptFormValues("src/app/(staff)/x/Form.tsx", "export function X() { const [state, formAction, pending] = useActionState(a, null); return (" + body + "); }");

describe("a refused save keeps what was typed", () => {
  it("catches a form with two inputs that hands React its action", () => {
    const hits = run('<form action={formAction}><input type="hidden" name="id" /><TextInput name="a" /><TextArea name="b" /></form>');
    expect(hits).toHaveLength(1);
    expect(hits[0].message).toContain("useKeptForm");
  });
  it("accepts a form with one typed input (a hidden id does not count)", () => {
    expect(run('<form action={formAction}><input type="hidden" name="id" /><TextInput name="a" /></form>')).toEqual([]);
  });
  it("accepts a form that does not use the action as its action", () => {
    expect(run("<form {...formProps}><TextInput name='a' /><TextInput name='b' /></form>")).toEqual([]);
  });
  it("is clean on every staff form today", () => {
    expect(scanRule(keptFormValues, ["src/app/(staff)"], isAppTsx)).toEqual([]);
  });
});
