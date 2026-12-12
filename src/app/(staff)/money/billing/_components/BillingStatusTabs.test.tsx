import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BillingStatusTabs } from "./BillingStatusTabs";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

const counts = { open: 14, billed: 9, waived: 1, upcoming: 0, due: 0, overdue: 14, cancelled: 0, all: 24 };

// The five status tabs share the line on a phone; the timing tabs stay compact.
describe("BillingStatusTabs", () => {
  const markup = renderToStaticMarkup(<BillingStatusTabs tab="open" counts={counts} filter={{ tab: "open" }} />);

  it("wraps the five status tabs three to a line on a phone", () => {
    expect(markup).toContain('class="seg seg-thirds" role="tablist" aria-label="Billing status"');
  });

  it("keeps the timing tabs compact", () => {
    expect(markup).toContain('class="seg seg-compact" role="tablist" aria-label="Open lines by timing"');
  });
});
