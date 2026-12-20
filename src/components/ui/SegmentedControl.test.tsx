import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SegmentedControl } from "./SegmentedControl";

const items = [{ value: "a", label: "A" }];

describe("SegmentedControl classes", () => {
  it("gives the thirds layout to a control that asks for it", () => {
    const markup = renderToStaticMarkup(<SegmentedControl items={items} value="a" onChange={() => {}} thirds />);
    expect(markup).toContain('class="seg seg-thirds"');
  });

  it("gives the two-column grid to a control that asks for it", () => {
    const markup = renderToStaticMarkup(<SegmentedControl items={items} value="a" onChange={() => {}} grid />);
    expect(markup).toContain('class="seg seg-grid"');
  });

  it("keeps the plain pill when thirds is not asked for", () => {
    const markup = renderToStaticMarkup(<SegmentedControl items={items} value="a" onChange={() => {}} />);
    expect(markup).toContain('class="seg"');
    expect(markup).not.toContain("seg-thirds");
  });

  it("keeps the compact pill when compact is asked for", () => {
    const markup = renderToStaticMarkup(<SegmentedControl items={items} value="a" onChange={() => {}} compact />);
    expect(markup).toContain('class="seg seg-compact"');
    expect(markup).not.toContain("seg-thirds");
  });
});
