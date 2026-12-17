import { describe, expect, it } from "vitest";
import { certificateAccess } from "./certificate-access";

// Made-up recipient ids. Events are shaped as the audit rows are read by the certificate.
const ME = "zzRecipientA";
const OTHER = "zzRecipientB";
const portal = { access: "oakportal" };
const saved = { access: "oakportal", savedSignature: true, savedInitials: true };

describe("certificateAccess", () => {
  it("says signed in to Oakportal, with the saved-signature note for both pictures", () => {
    const events = [
      { action: "CONSENTED", recipientId: ME, metadata: portal },
      { action: "SIGNED", recipientId: ME, metadata: saved },
    ];
    expect(certificateAccess(events, ME, false)).toEqual({
      accessLabel: "Signed in to Oakportal",
      signatureNote: "Signature and initials: applied from saved signature",
    });
  });

  it("gives the signature-only and initials-only notes", () => {
    const sig = [{ action: "SIGNED", recipientId: ME, metadata: { access: "oakportal", savedSignature: true } }];
    expect(certificateAccess(sig, ME, false).signatureNote).toBe("Signature: applied from saved signature");
    const ini = [{ action: "SIGNED", recipientId: ME, metadata: { access: "oakportal", savedInitials: true } }];
    expect(certificateAccess(ini, ME, false).signatureNote).toBe("Initials: applied from saved signature");
  });

  it("gives no note when the pictures were drawn by hand", () => {
    const events = [{ action: "SIGNED", recipientId: ME, metadata: { access: "oakportal" } }];
    expect(certificateAccess(events, ME, false).signatureNote).toBeNull();
  });

  it("keeps the old wording for events written before this change (no metadata)", () => {
    const events = [{ action: "SIGNED", recipientId: ME, metadata: null }];
    expect(certificateAccess(events, ME, false)).toEqual({ accessLabel: "Secure link", signatureNote: null });
  });

  it("reads the signed event over the consent: a portal consent followed by a link signature reads Secure link", () => {
    const events = [
      { action: "CONSENTED", recipientId: ME, metadata: portal },
      { action: "SIGNED", recipientId: ME, metadata: null },
    ];
    expect(certificateAccess(events, ME, false).accessLabel).toBe("Secure link");
  });

  it("reads the consent when there is no signed event yet", () => {
    const events = [{ action: "CONSENTED", recipientId: ME, metadata: portal }];
    expect(certificateAccess(events, ME, false).accessLabel).toBe("Signed in to Oakportal");
  });

  it("ignores another recipient's event", () => {
    const events = [
      { action: "SIGNED", recipientId: OTHER, metadata: saved },
      { action: "SIGNED", recipientId: ME, metadata: null },
    ];
    expect(certificateAccess(events, ME, false)).toEqual({ accessLabel: "Secure link", signatureNote: null });
  });

  it("uses the access-code wording for a code-protected signer with no portal access", () => {
    expect(certificateAccess([], ME, true).accessLabel).not.toBe("Signed in to Oakportal");
  });
});
