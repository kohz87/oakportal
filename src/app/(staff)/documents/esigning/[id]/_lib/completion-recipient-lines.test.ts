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
    sender: null,
    ...patch,
  }) as unknown as Pick<EnvelopeView, "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "sender">;

const textOf = (rows: { name: string; text: string }[], name: string) => rows.find((row) => row.name === name)?.text;

describe("completionRecipientLines", () => {
  it("tells a signer the signed PDFs and the certificate are attached", () => {
    const rows = completionRecipientLines(envelope());
    expect(textOf(rows, "Ann Lee")).toBe("Email with 2 signed PDFs and the certificate of completion attached.");
    expect(textOf(rows, "Ben Tan")).toBe("Email with 1 signed PDF and the certificate of completion attached.");
  });

  it("gives a CC recipient the certificate too, and counts only the documents everyone sees", () => {
    const rows = completionRecipientLines(envelope());
    expect(textOf(rows, "Cy Lim")).toBe("Email with 1 signed PDF and the certificate of completion attached.");
  });

  it("does not count to zero for a CC recipient who may see no document", () => {
    const rows = completionRecipientLines(envelope({ documents: [{ id: "d2", visibility: "SIGNERS_ONLY" }] }));
    expect(textOf(rows, "Cy Lim")).toBe("Email with the certificate of completion attached; no signed PDFs.");
  });

  const annAsCc = { id: "r4", name: "Ann (copy)", email: "ann@example.test", type: "CC", documentIds: [] };
  const withAnnAsCc = () => [...envelope().recipients, annAsCc];

  it("gives a copy row the signer's mail when the address also signs", () => {
    const rows = completionRecipientLines(envelope({ recipients: withAnnAsCc() }));
    expect(textOf(rows, "Ann (copy)")).toBe("Email with 2 signed PDFs and the certificate of completion attached.");
  });

  it("promises no signers-only file to a signer who is mailed only as a copy", () => {
    const asCc = completionRecipientLines(envelope({ recipients: withAnnAsCc(), notifySignersOnCompletion: false }));
    const asExtra = completionRecipientLines(envelope({ completionCopyEmails: ["ann@example.test"], notifySignersOnCompletion: false }));
    for (const rows of [asCc, asExtra]) {
      expect(textOf(rows, "Ann Lee")).toBe("Email with 1 signed PDF and the certificate of completion attached.");
    }
  });

  it("says Nothing for a switch that is off", () => {
    const rows = completionRecipientLines(envelope({ notifySignersOnCompletion: false }));
    expect(textOf(rows, "Ann Lee")).toBe("Nothing.");
  });

  it("says no email goes when email is not set up here", () => {
    const rows = completionRecipientLines(envelope(), true);
    expect(textOf(rows, "Ann Lee")).toBe("No email: email is not set up here.");
  });

  it("adds one row per extra address, and not one for an address already listed", () => {
    const rows = completionRecipientLines(envelope({ completionCopyEmails: ["ann@example.test", "extra@example.test", "EXTRA@example.test"] }));
    expect(rows.map((row) => row.name)).toEqual(["Ann Lee", "Ben Tan", "Cy Lim", "extra@example.test"]);
  });

  it("shows what the sender gets as a signer or in CC, whatever the settings say", () => {
    const signer = completionRecipientLines(envelope({ notifySignersOnCompletion: false, sender: { name: "Ann Lee", email: "ANN@example.test" } }));
    expect(textOf(signer, "Ann Lee")).toBe("Email with 2 signed PDFs and the certificate of completion attached.");
    const cc = completionRecipientLines(envelope({ sender: { name: "Cy Lim", email: "cy@example.test" } }));
    expect(textOf(cc, "Cy Lim")).toBe("Email with 2 signed PDFs and the certificate of completion attached.");
  });
});
