import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { WhoGetsWhatCard } from "./WhoGetsWhatCard";

const envelope = {
  recipients: [{ id: "r1", name: "Ann Lee", email: "ann@example.test", type: "SIGNER", documentIds: ["d1"] }],
  documents: [{ id: "d1", visibility: "EVERYONE" }],
  completionCopyEmails: [],
  notifySignersOnCompletion: true,
  copyCcOnCompletion: false,
  attachCertificate: true,
} as unknown as EnvelopeView;

describe("WhoGetsWhatCard", () => {
  it("says how long the download links work, and that the sender gets nothing unless listed", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn />);
    expect(html).toContain("Who gets what");
    expect(html).toContain("Ann Lee");
    expect(html).toContain("Download links work for 7 days.");
    expect(html).toContain("The sender gets nothing automatically unless they are in this list.");
  });

  it("says emails carry no links when no public address is set up", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn={false} />);
    expect(html).toContain("No public address is set up, so emails carry no links.");
    expect(html).not.toContain("Download links work");
  });
});
