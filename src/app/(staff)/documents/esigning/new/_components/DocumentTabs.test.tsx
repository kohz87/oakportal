import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentTabs } from "./DocumentTabs";

const tabs = [
  { id: "D1", name: "ZZ UX TEST Lease.pdf", suffix: "", missing: false },
  { id: "D2", name: "ZZ UX TEST Minutes.pdf", suffix: "", missing: true },
];

describe("DocumentTabs", () => {
  it("marks the current tab selected and the others out of the tab order", () => {
    const html = renderToStaticMarkup(<DocumentTabs tabs={tabs} current={0} panelId="esg-doc-panel" onSelect={() => undefined} />);
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('aria-controls="esg-doc-panel"');
  });

  it("a tab with no signature field says so in a tooltip linked to it", () => {
    const html = renderToStaticMarkup(<DocumentTabs tabs={tabs} current={0} panelId="esg-doc-panel" onSelect={() => undefined} />);
    expect(html).toContain("No signature field yet");
    expect(html).toContain('role="tooltip"');
    expect(html).toContain('aria-describedby="doc-tab-tip-D2"');
    expect(html).toContain('id="doc-tab-tip-D2"');
    // The custom tooltip names the document, so the browser's title would say it twice.
    expect(html).not.toContain('title="ZZ UX TEST Minutes.pdf"');
    expect(html).toContain('<span>ZZ UX TEST Minutes.pdf</span><span>No signature field yet</span>');
  });

  it("every tab carries its whole name as accessible name, a complete one also as title and without a tooltip", () => {
    const html = renderToStaticMarkup(<DocumentTabs tabs={tabs} current={0} panelId="esg-doc-panel" onSelect={() => undefined} />);
    expect(html).toContain('title="ZZ UX TEST Lease.pdf"');
    expect(html).toContain('aria-label="ZZ UX TEST Lease.pdf"');
    expect(html).toContain('aria-label="ZZ UX TEST Minutes.pdf"');
    expect(html).toContain('<span class="esg-doc-tab-label">ZZ UX TEST Lease.pdf</span>');
    expect(html).not.toContain('aria-describedby="doc-tab-tip-D1"');
  });

  it("still renders a tab when there is one document", () => {
    const html = renderToStaticMarkup(
      <DocumentTabs tabs={[tabs[0]!]} current={0} panelId="esg-doc-panel" onSelect={() => undefined} />,
    );
    expect(html).toContain('role="tab"');
    expect(html).toContain("ZZ UX TEST Lease.pdf");
  });

  it("keeps the number of an equal name outside the part the ellipsis cuts, in the title and accessible name too", () => {
    const html = renderToStaticMarkup(
      <DocumentTabs
        tabs={[{ id: "D1", name: "ZZ UX TEST Lease.pdf", suffix: " (2)", missing: false }]}
        current={0}
        panelId="esg-doc-panel"
        onSelect={() => undefined}
      />,
    );
    expect(html).toContain('<span class="esg-doc-tab-label">ZZ UX TEST Lease.pdf</span><span class="esg-doc-tab-num"> (2)</span>');
    expect(html).toContain('aria-label="ZZ UX TEST Lease.pdf (2)"');
    expect(html).toContain('title="ZZ UX TEST Lease.pdf (2)"');
  });
});
