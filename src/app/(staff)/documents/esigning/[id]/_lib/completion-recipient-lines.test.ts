import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { completionRecipientLines } from "./completion-recipient-lines";

const envelope = (patch: Record<string, unknown> = {}) =>
  ({
    recipients: [
      { id: "r1", name: "Ann Lee", email: "ann@example.test", type: "SIGNER", documentIds: ["d1", "d2"] },
      { id: "r2", name: "Ben Tan", email: "ben@example.test", type: "SIGNER", documentIds: ["d1"] },
      { id: "r3", name: "Cy Lim", email: "cy@example.test", type: "CC", documentIds: ["d1", "d2"] },
    ],
    documents: [
      { id: "d1", visibility: "EVERYONE" },
      { id: "d2", visibility: "SIGNERS_ONLY" },
    ],
    completionCopyEmails: [],
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    ...patch,
  }) as unknown as Pick<EnvelopeView, "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "attachCertificate">;

const textOf = (rows: { name: string; text: string }[], name: string) => rows.find((row) => row.name === name)?.text;

describe("completionRecipientLines", () => {
  it("tells a signer about the certificate link when it is attached", () => {
    const rows = completionRecipientLines(envelope(), true);
    expect(textOf(rows, "Ann Lee")).toBe("Email with links to 2 signed PDFs and the certificate of completion.");
  });

  it("tells a signer there is no certificate link when none is attached, and uses the singular for one PDF", () => {
    const rows = completionRecipientLines(envelope({ attachCertificate: false }), true);
    expect(textOf(rows, "Ben Tan")).toBe("Email with links to 1 signed PDF (no certificate link).");
  });

  it("never gives a CC recipient the certificate, and counts only the documents everyone sees", () => {
    const rows = completionRecipientLines(envelope(), true);
    expect(textOf(rows, "Cy Lim")).toBe("Email with links to 1 signed PDF and the certificate check page; no certificate.");
    expect(textOf(rows, "Cy Lim")).not.toContain("certificate of completion");
  });

  it("does not count to zero for a CC recipient who may see no document", () => {
    const rows = completionRecipientLines(envelope({ documents: [{ id: "d2", visibility: "SIGNERS_ONLY" }] }), true);
    expect(textOf(rows, "Cy Lim")).toBe("Email with the certificate check page; no signed PDFs and no certificate.");
  });

  const annAsCc = { id: "r4", name: "Ann (copy)", email: "ann@example.test", type: "CC", documentIds: [] };
  const withAnnAsCc = () => [...envelope().recipients, annAsCc];

  it("gives a copy row the signer's mail when the address also signs", () => {
    const rows = completionRecipientLines(envelope({ recipients: withAnnAsCc() }), true);
    expect(textOf(rows, "Ann (copy)")).toBe("Email with links to 2 signed PDFs and the certificate of completion.");
  });

  it("promises no certificate to a signer who is mailed only as a copy", () => {
    const asCc = completionRecipientLines(envelope({ recipients: withAnnAsCc(), notifySignersOnCompletion: false }), true);
    const asExtra = completionRecipientLines(envelope({ completionCopyEmails: ["ann@example.test"], notifySignersOnCompletion: false }), true);
    for (const rows of [asCc, asExtra]) {
      expect(textOf(rows, "Ann Lee")).toBe("Email with links to 1 signed PDF and the certificate check page; no certificate.");
    }
  });

  it("says Nothing for a switch that is off", () => {
    const rows = completionRecipientLines(envelope({ notifySignersOnCompletion: false }), true);
    expect(textOf(rows, "Ann Lee")).toBe("Nothing.");
  });

  it("says there are no links when no public address is set up", () => {
    const rows = completionRecipientLines(envelope(), false);
    expect(textOf(rows, "Ann Lee")).toBe("Email with the certificate ID, no links.");
    expect(textOf(rows, "Cy Lim")).toBe("Email with the certificate ID, no links.");
  });

  it("adds one row per extra address, and not one for an address already listed", () => {
    const rows = completionRecipientLines(envelope({ completionCopyEmails: ["ann@example.test", "extra@example.test", "EXTRA@example.test"] }), true);
    expect(rows.map((row) => row.name)).toEqual(["Ann Lee", "Ben Tan", "Cy Lim", "extra@example.test"]);
  });
});
