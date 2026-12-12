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
  sender: { name: "Priya Nair", email: "priya@example.test" },
} as unknown as EnvelopeView;

describe("WhoGetsWhatCard", () => {
  it("says the files are attached, when links are used, and that the sender always gets them", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn />);
    expect(html).toContain("Who gets what");
    expect(html).toContain("Ann Lee");
    expect(html).toContain("Email with 1 signed PDF and the certificate of completion attached.");
    expect(html).toContain("Files too large to attach are sent as download links that work for 7 days.");
    expect(html).toContain("The sender always gets every signed document.");
  });

  it("promises no email when email is not set up here", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn mailOff />);
    expect(html).toContain("No email: email is not set up here.");
    expect(html).toContain("Email is not set up here, so no completion email is sent.");
    expect(html).not.toContain("attached");
    expect(html).not.toContain("download links");
    expect(html).not.toContain("sender");
  });

  it("goes by what was recorded once the completion emails have been tried", () => {
    const recorded = (notEmailed?: true) => ({ ...envelope, events: [{ action: "EMAIL_SENT", mail: "completion", notEmailed }] }) as unknown as EnvelopeView;
    expect(renderToStaticMarkup(<WhoGetsWhatCard envelope={recorded(true)} linksOn />)).toContain("No email: email is not set up here.");
    expect(renderToStaticMarkup(<WhoGetsWhatCard envelope={recorded()} linksOn mailOff />)).toContain("certificate of completion attached");
  });

  it("says large files cannot be linked when no public address is set up", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={envelope} linksOn={false} />);
    expect(html).toContain("No public address is set up, so files too large to attach cannot be linked.");
    expect(html).not.toContain("that work for");
  });

  it("says the sender gets no copy when they have no usable address", () => {
    const html = renderToStaticMarkup(<WhoGetsWhatCard envelope={{ ...envelope, sender: null }} linksOn />);
    expect(html).toContain("The sender has no usable email address, so gets no copy of their own.");
    expect(html).not.toContain("always gets");
  });

  const done = (kind: string, events: object[], sender: unknown = (envelope as { sender: unknown }).sender) =>
    renderToStaticMarkup(
      <WhoGetsWhatCard
        envelope={{ ...envelope, sender, events, status: "COMPLETED", pdfGenerationStatus: "COMPLETED", artifacts: [{ kind }] } as unknown as EnvelopeView}
        linksOn
      />,
    );
  const mailed = [{ action: "EMAIL_SENT", mail: "completion" }];

  it("claims nothing about attachments for a completed envelope with no signed file carrying the certificate", () => {
    const older = done("SIGNED_DOCUMENT", mailed);
    expect(older).toContain("The completion emails for this envelope are listed in the history.");
    for (const gone of ["attached", "always gets", "Ann Lee"]) expect(older).not.toContain(gone);
  });

  it("claims nothing for a completed envelope with no completion email recorded, such as an imported one", () => {
    const imported = done("DOCUMENT_WITH_CERTIFICATE", []);
    expect(imported).toContain("No completion emails are recorded for this envelope.");
    for (const gone of ["attached", "always gets", "Ann Lee"]) expect(imported).not.toContain(gone);
  });

  it("says the emails are being sent just after completion, before any is recorded", () => {
    const html = renderToStaticMarkup(
      <WhoGetsWhatCard
        envelope={{ ...envelope, status: "COMPLETED", pdfGenerationStatus: "COMPLETED", completedAt: new Date(), artifacts: [{ kind: "DOCUMENT_WITH_CERTIFICATE" }], recipients: [{ ...envelope.recipients[0]!, documentIds: ["d1"] }] } as unknown as EnvelopeView}
        linksOn
      />,
    );
    expect(html).toContain("The completion emails are being sent. The history lists each one.");
    expect(html).not.toContain("attached");
  });

  it("says nothing about the sender's copy once completed, whoever the sender is now", () => {
    for (const sender of [null, { name: "Priya Nair", email: "priya@example.test" }]) {
      const html = done("DOCUMENT_WITH_CERTIFICATE", mailed, sender);
      expect(html).toContain("certificate of completion attached");
      expect(html).not.toContain("sender");
    }
  });
});
