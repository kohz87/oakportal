import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClipName } from "./ClipName";

describe("ClipName", () => {
  it("keeps the whole name as text and as the hover title, and marks it to be cut at about forty characters", () => {
    const long = "W".repeat(200);
    const html = renderToStaticMarkup(<ClipName name={long} />);
    expect(html).toContain('class="clip-name"');
    expect(html).toContain('title="' + long + '"');
    expect(html).toContain(">" + long + "<");
  });
  it("adds an extra class when asked", () => {
    expect(renderToStaticMarkup(<ClipName name="Kopi Lane" className="x" />)).toContain('class="clip-name x"');
  });
});
