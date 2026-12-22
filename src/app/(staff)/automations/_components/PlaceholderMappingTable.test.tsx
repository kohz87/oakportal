import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PlaceholderMappingTable } from "./PlaceholderMappingTable";

const render = (source: string) =>
  renderToStaticMarkup(<PlaceholderMappingTable keys={["k"]} values={{ k: source }} answerChoices={[]} readOnly={false} onChange={vi.fn()} />);

describe("PlaceholderMappingTable", () => {
  // Just chosen, only a space typed, and text with spaces at the ends: the box stays, holding what was typed.
  it.each([
    ["const:", ""],
    ["const: ", " "],
    ["const:ZZ UX TEST ", "ZZ UX TEST "],
  ])("keeps the fixed text box for %j", (source, text) => {
    const html = render(source);
    expect(html).toContain('aria-label="k fixed text"');
    expect(html).toContain('value="' + text + '"');
    expect(html).toMatch(/<option value="const" selected="">A fixed text<\/option>/);
  });

  it("warns while the fixed text is empty, and not once there is one", () => {
    expect(render("const:")).toContain("Choose where this comes from before you turn the automation on.");
    expect(render("const:ZZ")).not.toContain("Choose where this comes from before you turn the automation on.");
  });
});
