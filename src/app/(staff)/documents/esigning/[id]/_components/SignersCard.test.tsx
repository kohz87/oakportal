import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { SignersCard } from "./SignersCard";

describe("SignersCard", () => {
  it("Add signers on a draft returns to the envelope page", () => {
    const envelope = { id: "e1", status: "DRAFT", recipients: [] } as unknown as EnvelopeView;
    const html = renderToStaticMarkup(<SignersCard envelope={envelope} />);
    expect(html).toContain('href="/documents/esigning/new?envelope=e1&amp;back=%2Fdocuments%2Fesigning%2Fe1"');
  });

  it("says a shared or never-emailed link is ready to share, not sent", () => {
    const signer = { id: "r1", name: "Mei Ling Tan", type: "SIGNER", status: "NOTIFIED", role: null };
    const html = (patch: object) =>
      renderToStaticMarkup(<SignersCard envelope={{ id: "e1", status: "SENT", deliveryMethod: "EMAIL", recipients: [signer], events: [], ...patch } as unknown as EnvelopeView} />);
    expect(html({})).toContain("Link sent");
    expect(html({ deliveryMethod: "SHARE_LINK" })).toContain("Link ready to share");
    expect(html({ events: [{ action: "EMAIL_FAILED", recipientId: "r1", mail: "invite", notEmailed: true }] })).toContain("Link ready to share");
    expect(html({ events: [{ action: "EMAIL_FAILED", recipientId: "r1", mail: "invite" }] })).toContain("Link ready to share");
  });
});
