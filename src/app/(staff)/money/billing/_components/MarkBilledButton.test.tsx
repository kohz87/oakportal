import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MarkBilledButton } from "./MarkBilledButton";

vi.mock("./BillingBulkBar", () => ({ BillingBulkBar: () => null }));

// With no lines ticked, the disabled button says what to do: tick open lines.
describe("MarkBilledButton", () => {
  it("asks for open lines to be ticked when none are ticked", () => {
    const markup = renderToStaticMarkup(<MarkBilledButton defaultBilledDate="2026-12-12" rows={[]} />);
    expect(markup).toContain("Tick one or more open lines below first");
    expect(markup).not.toContain("open rows");
  });
});
