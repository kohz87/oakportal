import { describe, expect, it } from "vitest";
import { formNoValidate } from "./form-no-validate";
import { isAppTsx } from "./is-app-tsx";
import { scanRule } from "./scan-rule";

const run = (body: string, path = "src/app/(staff)/x/Form.tsx") => formNoValidate(path, "export const X = () => (" + body + ");");

describe("no browser validation bubble", () => {
  it("accepts a form that spreads formProps or sets noValidate", () => {
    expect(run('<form {...formProps}><input required /></form>')).toEqual([]);
    expect(run('<form noValidate onSubmit={f}><TextInput required /></form>')).toEqual([]);
  });
  it("catches email, url, min, max, minLength and pattern boxes too", () => {
    expect(run('<form action={a}><TextInput type="email" name="a" /></form>')).toHaveLength(1);
    expect(run('<form action={a}><input type="url" name="a" /></form>')).toHaveLength(1);
    expect(run('<form action={a}><TextInput type="number" min={1} name="a" /></form>')).toHaveLength(1);
    expect(run('<form action={a}><input name="a" max="9" /></form>')).toHaveLength(1);
    expect(run('<form action={a}><input name="a" pattern="[0-9]+" /></form>')).toHaveLength(1);
    expect(run('<form action={a}><input name="a" minLength={3} /></form>')).toHaveLength(1);
  });
  it("accepts a form with no checked input", () => {
    expect(run('<form action={a}><input name="q" /></form>')).toEqual([]);
  });
  it("catches a form with a required input and neither", () => {
    const hits = run('<form action={a}><Field label="A"><TextInput name="a" required /></Field></form>');
    expect(hits).toHaveLength(1);
    expect(hits[0].message).toContain("noValidate");
  });
  it("skips the deliberate forms", () => {
    expect(run('<form action={a}><input required /></form>', "src/components/shell/ask-score/AskScoreQuestionForm.tsx")).toEqual([]);
  });
  it("is clean on every staff and sign-in form today", () => {
    expect(scanRule(formNoValidate, ["src/app/(staff)", "src/app/(auth)"], isAppTsx)).toEqual([]);
  });
});
