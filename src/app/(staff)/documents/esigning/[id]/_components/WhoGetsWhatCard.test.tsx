import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { WhoGetsWhatCard } from "./WhoGetsWhatCard";

const envelope = {
  recipients: [{ id: "r1", name: "Ann Lee", email: "ann@example.test", type: "SIGNER", documentIds: ["d1"] }],
  documents: [{ id: "d1", visibility: "EVERYONE" }],
  completionCopyEmails: [],
  events: [],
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

  it("promises no email when email is not set up here", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn mailOff />);
    expect(html).toContain("No email: email is not set up here.");
    expect(html).toContain("Email is not set up here, so no completion email is sent.");
    expect(html).not.toContain("Email with links");
    expect(html).not.toContain("Download links work");
  });

  it("goes by what was recorded once the completion emails have been tried", () => {
    const recorded = (notEmailed?: true) => ({ ...envelope, events: [{ action: "EMAIL_SENT", mail: "completion", notEmailed }] }) as unknown as EnvelopeView;
    expect(renderToStaticMarkup(<WhoGetsWhatCard envelope={recorded(true)} linksOn />)).toContain("No email: email is not set up here.");
    expect(renderToStaticMarkup(<WhoGetsWhatCard envelope={recorded()} linksOn mailOff />)).toContain("Email with links");
  });

  it("says emails carry no links when no public address is set up", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn={false} />);
    expect(html).toContain("No public address is set up, so emails carry no links.");
    expect(html).not.toContain("Download links work");
  });
});
