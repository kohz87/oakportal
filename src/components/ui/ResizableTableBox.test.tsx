import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResizableTableBox } from "./ResizableTableBox";

describe("ResizableTableBox", () => {
  it("wraps its table unchanged in the t-own box with a data-box id", () => {
    const html = renderToStaticMarkup(
      <ResizableTableBox tableId="esigning-list">
        <table className="t">
          <thead>
            <tr>
              <th data-col="title">Title</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>ZZ UX TEST row</td>
            </tr>
          </tbody>
        </table>
      </ResizableTableBox>,
    );
    expect(html).toMatch(/^<div class="t-own" data-box="[^"]+"><table class="t"><thead><tr><th data-col="title">Title<\/th><\/tr><\/thead>/);
    expect(html).toContain("<td>ZZ UX TEST row</td>");
    // Handles and the width style come after mount, so the first markup has neither.
    expect(html).not.toContain("<style>");
    expect(html).not.toContain("col-grip");
  });
});
