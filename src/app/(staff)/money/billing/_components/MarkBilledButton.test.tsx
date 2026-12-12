import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MarkBilledButton } from "./MarkBilledButton";

vi.mock("./BillingBulkBar", () => ({ BillingBulkBar: () => null }));

const row = (status: string) => ({ id: status, status }) as never;

// With no lines ticked, the disabled button says what to do: tick open lines, or that there are none here.
describe("MarkBilledButton", () => {
  it("asks for open lines to be ticked when open lines are on the page", () => {
    const markup = renderToStaticMarkup(<MarkBilledButton defaultBilledDate="2026-12-12" rows={[row("OPEN")]} />);
    expect(markup).toContain("Tick one or more open lines below first");
  });

  it("points to the Open tab when the page has only billed lines and open lines are elsewhere", () => {
    const markup = renderToStaticMarkup(<MarkBilledButton defaultBilledDate="2026-12-12" rows={[row("BILLED")]} openElsewhere />);
    expect(markup).toContain("No open lines here to mark. Choose the Open tab.");
    expect(markup).not.toContain("Tick one or more");
  });

  it("says there are no open lines to mark when the page is empty", () => {
    const markup = renderToStaticMarkup(<MarkBilledButton defaultBilledDate="2026-12-12" rows={[]} />);
    expect(markup).toContain("No open lines here to mark");
    expect(markup).not.toContain("Choose the Open tab");
  });
});
