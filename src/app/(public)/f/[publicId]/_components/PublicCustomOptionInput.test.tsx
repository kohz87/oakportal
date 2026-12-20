import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicCustomOptionInput } from "./PublicCustomOptionInput";

const options = [
  { value: "MB", label: "Made up beta" },
  { value: "SG", label: "Made up alpha" },
];

function html(value = "", required = false): string {
  return renderToStaticMarkup(
    <PublicCustomOptionInput id="pick" name="answer:PICK" options={options} value={value} required={required} aria={{ "aria-describedby": "pick-err" }} />,
  );
}

describe("PublicCustomOptionInput", () => {
  it("renders an input with a datalist", () => {
    const markup = html();
    expect(markup).toContain('list="pick-choices"');
    expect(markup).toContain("<datalist");
    expect(markup).toContain("Choose or type");
  });

  it("datalist has every option with its label", () => {
    const markup = html();
    // The list offers the wording, so picking a suggestion never puts a stored code in the box.
    expect(markup).toContain('<option value="Made up beta"');
    expect(markup).toContain('<option value="Made up alpha"');
    expect(markup).not.toContain('value="MB"');
  });

  it("a stored code from a draft shows as its wording", () => {
    expect(html("MB")).toContain('value="Made up beta"');
  });

  it("keeps a typed value from the draft", () => {
    expect(html("Made up town")).toContain('value="Made up town"');
  });

  it("required and aria are passed", () => {
    const markup = html("", true);
    expect(markup).toContain("required");
    expect(markup).toContain('aria-describedby="pick-err"');
  });
});
