import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentTabs } from "./DocumentTabs";

const tabs = [
  { id: "D1", label: "Lease.pdf", fullName: "ZZ UX TEST Lease.pdf", missing: false },
  { id: "D2", label: "Minutes.pdf", fullName: "ZZ UX TEST Minutes.pdf", missing: true },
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
    expect(html).not.toContain('title="ZZ UX TEST Minutes.pdf"');
  });

  it("a complete tab carries its full name as a title and has no tooltip", () => {
    const html = renderToStaticMarkup(<DocumentTabs tabs={tabs} current={0} panelId="esg-doc-panel" onSelect={() => undefined} />);
    expect(html).toContain('title="ZZ UX TEST Lease.pdf"');
    expect(html).not.toContain('aria-describedby="doc-tab-tip-D1"');
  });

  it("still renders a tab when there is one document", () => {
    const html = renderToStaticMarkup(
      <DocumentTabs tabs={[tabs[0]!]} current={0} panelId="esg-doc-panel" onSelect={() => undefined} />,
    );
    expect(html).toContain('role="tab"');
    expect(html).toContain("Lease.pdf");
  });
});
