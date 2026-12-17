import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BulkOutcome } from "@/server/generation/run-bulk-generated-documents";
import { BulkResultDialog } from "./BulkResultDialog";

const outcomes: BulkOutcome[] = [
  { id: "d1", title: "ZZ UX TEST Done", outcome: "done", reason: null, link: null },
  { id: "d2", title: "ZZ UX TEST Archived", outcome: "skipped", reason: "already archived", link: null },
  { id: "d3", title: "ZZ UX TEST Sent", outcome: "refused", reason: 'Used by the envelope "ZZ UX TEST Pack", which is sent.', link: { href: "/documents/esigning/env1", label: "Open the envelope" } },
];

describe("BulkResultDialog", () => {
  const render = () =>
    renderToStaticMarkup(
      <BulkResultDialog open summary="3 archived, 1 skipped: already archived" outcomes={outcomes} onClose={() => undefined} />,
    );

  it("names the summary and lists only the skipped and refused documents", () => {
    const html = render();
    expect(html).toContain("3 archived, 1 skipped: already archived");
    expect(html).toContain("ZZ UX TEST Archived");
    expect(html).toContain("already archived");
    expect(html).toContain("ZZ UX TEST Sent");
    expect(html).not.toContain("ZZ UX TEST Done");
  });

  it("links a refused document to its envelope", () => {
    expect(render()).toContain('href="/documents/esigning/env1"');
    expect(render()).toContain("Open the envelope");
  });

  it("says how many more were left out than it lists", () => {
    const html = renderToStaticMarkup(<BulkResultDialog open summary="s" outcomes={outcomes} more={12} onClose={() => undefined} />);
    expect(html).toContain("and 12 more, listed in Not included.txt in the zip");
    expect(render()).not.toContain("more, listed");
  });

  it("has one Close button", () => {
    expect(render()).toContain(">Close<");
  });
});
