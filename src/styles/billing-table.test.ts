import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const billing = readFileSync(join(__dirname, "billing.css"), "utf8");

// The billing table's style rules: the Timing header stays, the totals label wraps, and empty cells are hidden on cards only.
describe("billing table styles", () => {
  it("does not hide the first header, which is Timing once the select column is gone", () => {
    expect(billing).not.toContain("th:first-child");
  });
  it("lets the totals label wrap, with a selector that outranks the fixed column's nowrap", () => {
    expect(billing).toContain(".billing-table table.t.cols-fixed tfoot td:not(.num) { white-space: normal; }");
  });
  it("hides the empty Select cell on phone cards only, where a hidden cell cannot shift a column", () => {
    expect(billing).toContain("@media(max-width:767.98px),(max-width:900px) and (max-height:560px){.billing-table table.t tbody td:empty{display:none}}");
    expect(billing.match(/td:empty\{display:none\}/g)).toHaveLength(1);
  });
});
