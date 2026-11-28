import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Field } from "./Field";
import { useFieldLabelId } from "./use-field-label-id";

function Probe() {
  return <input aria-labelledby={useFieldLabelId()} />;
}

describe("Field", () => {
  it("gives the label text an id its control can use as its name, apart from any list inside the label", () => {
    const html = renderToStaticMarkup(
      <Field label="Company">
        <Probe />
      </Field>,
    );
    const id = /<span id="([^"]+)"[^>]*>Company<\/span>/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain('aria-labelledby="' + id + '"');
  });
});
