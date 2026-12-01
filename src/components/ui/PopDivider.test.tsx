import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MoreMenu } from "./MoreMenu";
import { PopDivider } from "./PopDivider";

describe("PopDivider", () => {
  it("is a separator a screen reader can skip", () => {
    const html = renderToStaticMarkup(<PopDivider />);
    expect(html).toContain('role="separator"');
    expect(html).toContain("pop-sep");
  });
});

describe("MoreMenu button words", () => {
  it("shows the dots by default and words when given", () => {
    const dots = renderToStaticMarkup(<MoreMenu label="More actions">{() => null}</MoreMenu>);
    expect(dots).toContain('aria-label="More actions"');
    expect(dots).toContain("<svg");
    const words = renderToStaticMarkup(<MoreMenu label="Remove a detail" text="Remove…">{() => null}</MoreMenu>);
    expect(words).toContain('aria-label="Remove a detail"');
    expect(words).toContain("Remove…");
    expect(words).not.toContain("<svg");
  });
});
