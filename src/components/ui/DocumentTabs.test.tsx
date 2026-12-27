import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { DocumentTab } from "./document-tab-types";
import { DocumentTabs } from "./DocumentTabs";
import { DocumentTabsMore } from "./DocumentTabsMore";

const width = vi.hoisted(() => ({ now: 0 }));
vi.mock("./use-element-width", () => ({ useElementWidth: () => width.now }));

const documents: DocumentTab[] = [
  { id: "a", name: "ZZ UX TEST Lease.pdf", state: "done", note: "Complete" },
  { id: "b", name: "ZZ UX TEST Minutes.pdf", state: "todo", note: "2 to fill in", count: 2 },
  { id: "c", name: "ZZ UX TEST Notice.pdf", state: "none" },
];
const show = (list: DocumentTab[], current = "a") => renderToStaticMarkup(<DocumentTabs documents={list} current={current} panelId="panel" onSelect={() => undefined} />);

describe("DocumentTabs", () => {
  it("the chosen tab is in the tab order and names its panel, the others are not", () => {
    const [a, b] = show(documents).split("<button").slice(1);
    expect(a).toMatch(/id="doc-tab-a" class="doc-tab on is-done" aria-selected="true" aria-controls="panel"/);
    expect(a).toContain('tabindex="0"');
    expect(b).toMatch(/aria-selected="false"/);
    expect(b).toContain('tabindex="-1"');
  });

  it("says how each document stands under its name and in its accessible name, with a check mark for a complete one", () => {
    const html = show(documents);
    expect(html).toContain('aria-label="ZZ UX TEST Lease.pdf, Complete"');
    expect(html).toContain(">✓ Complete</span>");
    expect(html).toContain('aria-label="ZZ UX TEST Minutes.pdf, 2 to fill in"');
    expect(html).toContain('<span class="doc-tab-note is-todo">2 to fill in</span>');
    expect(html).toContain('aria-label="ZZ UX TEST Notice.pdf"');
  });

  it("low ones, with little room: the number or a check mark before the name, the words in the title", () => {
    width.now = 590;
    const html = show([...documents, { id: "d", name: "ZZ Four", state: "todo", note: "No signature field yet" }]);
    width.now = 0;
    expect(html).toContain('class="doc-tabs is-compact"');
    expect(html).toMatch(/is-todo" aria-hidden="true">2<\/span><span class="doc-tab-name">/);
    expect(html).toMatch(/is-done" aria-hidden="true">✓</);
    expect(html).toMatch(/title="ZZ Four\nNo signature field yet"/);
    expect(html).not.toContain("doc-tab-note");
  });

  it("keeps the number of an equal name outside the part the ellipsis cuts, in the title and accessible name too", () => {
    const html = show([documents[0]!, { ...documents[0]!, id: "z" }]);
    expect(html).toContain('<span class="doc-tab-label">ZZ UX TEST Lease.pdf</span><span class="doc-tab-num"> (2)</span>');
    expect(html).toContain('aria-label="ZZ UX TEST Lease.pdf (2), Complete"');
    expect(html).toContain('title="ZZ UX TEST Lease.pdf (2)"');
  });

  it("+N is orange and says how many are not complete, or green with a check mark when all are", () => {
    const more = (list: DocumentTab[]) => renderToStaticMarkup(<DocumentTabsMore documents={list} onPick={() => undefined} />);
    expect(more(documents)).toContain('class="doc-tab is-todo" aria-label="3 more documents, 1 not complete"');
    expect(more(documents.slice(0, 1))).toMatch(/class="doc-tab is-done" aria-label="1 more document, all complete".*✓.*\+1</);
  });
});
