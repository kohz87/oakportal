import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlacingNote } from "./PlacingNote";

describe("PlacingNote", () => {
  it("says what the next click places, and for whom", () => {
    const html = renderToStaticMarkup(<PlacingNote tool="SIGNATURE" signerName="Ana Lim" onStop={() => undefined} />);
    expect(html).toContain("Placing:");
    expect(html).toContain("Signature for Ana Lim");
  });

  it("renders nothing when no tool is armed", () => {
    expect(renderToStaticMarkup(<PlacingNote tool={null} signerName="Ana Lim" onStop={() => undefined} />)).toBe("");
  });
});
