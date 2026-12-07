import { describe, expect, it } from "vitest";
import { fieldMessagesInField } from "./field-messages-in-field";
import { isAppTsx } from "./is-app-tsx";
import { scanRule } from "./scan-rule";

const run = (body: string) => fieldMessagesInField("src/app/(staff)/x/Form.tsx", "export const X = () => (" + body + ");");

describe("form messages sit inside their field", () => {
  it("accepts a message in the Field of its input", () => {
    expect(run('<Field label="A"><TextInput name="reason" /><FieldMessages name="reason" messages={e.reason} /></Field>')).toEqual([]);
    expect(run('<fieldset><input name="tick" /><FieldMessages name="tick" messages={e.tick} /></fieldset>')).toEqual([]);
  });
  it("catches a message outside any Field", () => {
    const hits = run('<form><Field label="A"><TextInput name="reason" /></Field><FieldMessages name="reason" messages={e.reason} /></form>');
    expect(hits).toHaveLength(1);
    expect(hits[0].message).toContain("outside a <Field>");
  });
  it("catches a message with no name, or a name that is not an input of its Field", () => {
    expect(run('<Field label="A"><TextInput name="reason" /><FieldMessages messages={e.reason} /></Field>')[0].message).toContain('no name="..."');
    expect(run('<Field label="A"><TextInput name="reason" /><FieldMessages name="other" messages={e.other} /></Field>')[0].message).toContain("matches no input name");
  });
  it("lets a computed input name and a prefixed key through", () => {
    expect(run('<Field label="A"><TextInput name={a ? undefined : "relationship"} /><FieldMessages name="relationship" /></Field>')).toEqual([]);
    expect(run('<Field label="A"><DateInput name="periodStart" /><FieldMessages name="sample.periodStart" /></Field>')).toEqual([]);
  });
  it("does not match names that only share letters", () => {
    expect(run('<Field label="A"><TextInput name="firstName" /><FieldMessages name="name" /></Field>')).toHaveLength(1);
  });
  it("is clean on every staff form today", () => {
    expect(scanRule(fieldMessagesInField, ["src/app/(staff)"], isAppTsx)).toEqual([]);
  });
});
