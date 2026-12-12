import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignerRow } from "./SignerRow";

vi.mock("../_lib/recipient-detail-text", () => ({ recipientDetailText: () => "detail" }));
vi.mock("../_lib/stopped-signer-text", () => ({ stoppedSignerText: () => null }));

const NAME = "Tan Mei Ling Gwendolyn Alexandra";

// The signature span only; the status pill carries its own title attribute.
const sigTag = (html: string) => html.match(/<span class="sig"[^>]*>/)?.[0] ?? "";

describe("a signer row", () => {
  it("gives a signed name its full text, so a name cut short on a phone can be read", () => {
    const recipient = { status: "SIGNED", name: NAME, role: "Signer" } as never;
    const html = renderToStaticMarkup(<SignerRow recipient={recipient} envelopeStatus="COMPLETED" />);
    expect(sigTag(html)).toContain('title="' + NAME + '"');
  });

  it("gives no title while the signer has not signed", () => {
    const recipient = { status: "PENDING", name: NAME, role: "Signer" } as never;
    const html = renderToStaticMarkup(<SignerRow recipient={recipient} envelopeStatus="COMPLETED" />);
    expect(sigTag(html)).not.toContain("title=");
  });
});
