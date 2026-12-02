import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { REAL_DATE_MESSAGE } from "@/lib/validation/date-message";
import { dateInputMessage } from "./date-input-message";
import { Field } from "./Field";
import { DateInput } from "./DateInput";

// A date box and a server message for the same field must never both say "enter a date".
describe("date messages", () => {
  it("one wording and one example date for typed text, the server and the shared messages", () => {
    expect(dateInputMessage("abc")).toBe(REAL_DATE_MESSAGE);
    expect(dateInputMessage("32 Feb 2027")).toBe(REAL_DATE_MESSAGE);
    expect(REAL_DATE_MESSAGE).toBe("Enter a real date, like 15 Mar 2027.");
  });
  it("the server message sits in the same field as the box, marked so the stylesheet can hide it while the box shows its own", () => {
    const html = renderToStaticMarkup(
      <Field label="Rate date">
        <DateInput name="rateDate" defaultValue="abc" />
        <FieldMessages name="rateDate" messages={[REAL_DATE_MESSAGE]} />
      </Field>,
    );
    expect(html).toContain('class="date-input"');
    expect(html).toMatch(/<p[^>]*class="form-error"[^>]*data-field-error="rateDate"/);
    const css = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");
    expect(css).toContain(".field:has(.date-input .form-error) [data-field-error]{display:none}");
  });
});
