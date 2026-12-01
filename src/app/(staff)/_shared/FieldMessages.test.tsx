import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FieldMessages } from "./FieldMessages";

describe("FieldMessages", () => {
  it("marks the messages with the key they came from, so typing in the field can clear them", () => {
    const html = renderToStaticMarkup(<FieldMessages name="uen" messages={["Enter a valid UEN."]} />);
    expect(html).toContain('data-field-error="uen"');
    expect(html).toContain("Enter a valid UEN.");
  });
  it("lists every key when one message stands for several", () => {
    expect(renderToStaticMarkup(<FieldMessages name={["day", "month"]} messages={["Pick a date."]} />)).toContain('data-field-error="day month"');
  });
  it("carries an id for aria-describedby, and renders nothing without messages", () => {
    expect(renderToStaticMarkup(<FieldMessages id="why" messages={["Wrong."]} />)).toContain('id="why"');
    expect(renderToStaticMarkup(<FieldMessages name="uen" messages={[]} />)).toBe("");
  });
});
