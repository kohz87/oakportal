import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RemindChoices } from "./RemindChoices";

vi.mock("../[id]/_components/CopyLinkButton", () => ({
  CopyLinkButton: ({ envelopeId, recipientId, name }: { envelopeId: string; recipientId: string; name: string }) => (
    <button data-ref={envelopeId + "/" + recipientId}>Copy link for {name}</button>
  ),
}));

const render = (preview: { send: string[]; others: { id: string; name: string; text: string; canCopy: boolean }[]; notice: string | null }) =>
  renderToStaticMarkup(<RemindChoices envelopeId="e1" preview={{ ok: true, ...preview }} />);

describe("RemindChoices", () => {
  it("says why no email goes out, and offers each waiting signer's own link", () => {
    const html = render({
      send: [],
      others: [
        { id: "r1", name: "Ken Lim", text: "Ken Lim", canCopy: true },
        { id: "r2", name: "Arun Nair", text: "Arun Nair: Waiting for Ken Lim", canCopy: false },
      ],
      notice: "You share the links for this envelope, so no email goes out.",
    });
    expect(html).toContain("You share the links for this envelope, so no email goes out.");
    expect(html).toContain('data-ref="e1/r1"');
    expect(html).not.toContain('data-ref="e1/r2"');
    expect(html).toContain("Arun Nair: Waiting for Ken Lim");
    expect(html).not.toContain("Will be emailed:");
  });

  it("lists who will be emailed, apart from those who will not", () => {
    const html = render({ send: ["Mei Ling Tan"], others: [{ id: "r1", name: "Ken Lim", text: "Ken Lim: No email address", canCopy: true }], notice: null });
    expect(html.indexOf("Will be emailed:")).toBeLessThan(html.indexOf("Mei Ling Tan"));
    expect(html.indexOf("Not emailed:")).toBeLessThan(html.indexOf("Ken Lim: No email address"));
  });
});
