import { describe, expect, it } from "vitest";
import { fieldErrorsOnly } from "./field-errors-only";
import { isAppTsx } from "./is-app-tsx";
import { scanRule } from "./scan-rule";

const run = (body: string) => fieldErrorsOnly("src/app/(staff)/x/Form.tsx", "export const X = () => (" + body + ");");

describe("field messages come from fieldErrors only", () => {
  it("accepts messages from fieldErrors", () => {
    expect(run('<FieldMessages name="a" messages={errors.a} />')).toEqual([]);
    expect(run('<FieldMessages name="a" messages={state?.fieldErrors?.a ?? []} />')).toEqual([]);
  });
  it("catches the whole-form error", () => {
    expect(run('<FieldMessages name="password" messages={state.error ? [state.error] : []} />')[0].message).toContain("FormError");
    expect(run('<FieldMessages name="password" messages={error ? [error] : undefined} />')).toHaveLength(1);
  });
  it("is clean on every file today", () => {
    expect(scanRule(fieldErrorsOnly, ["src"], isAppTsx)).toEqual([]);
  });
});
