import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DeleteDocumentDialog } from "./DeleteDocumentDialog";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("DeleteDocumentDialog", () => {
  const render = (blocker: Parameters<typeof DeleteDocumentDialog>[0]["blocker"]) =>
    renderToStaticMarkup(
      <DeleteDocumentDialog open onClose={() => undefined} documentId="d1" title="ZZ UX TEST Letter" blocker={blocker} />,
    );

  it("names the document and asks for a reason when nothing blocks it", () => {
    const html = render(null);
    expect(html).toContain('Delete &quot;ZZ UX TEST Letter&quot;?');
    expect(html).toContain("Reason for deleting");
    expect(html).toContain("recycle bin");
  });

  it("says why it cannot be deleted, links the envelope and has no Delete button", () => {
    const html = render({ reason: 'Used by the envelope "ZZ UX TEST Pack", which is sent.', link: { href: "/documents/esigning/env1", label: "Open the envelope" } });
    expect(html).toContain("can&#x27;t be deleted");
    expect(html).toContain('Used by the envelope &quot;ZZ UX TEST Pack&quot;, which is sent.');
    expect(html).toContain('href="/documents/esigning/env1"');
    expect(html).not.toContain(">Delete<");
  });
});
