import { describe, expect, it } from "vitest";
import { certificateEventLabel } from "./certificate-event-label";

describe("certificate event wording", () => {
  it("reads Signer unlocked for a staff unlock and Corrected for a draft correction", () => {
    expect(certificateEventLabel("CORRECTED")).toBe("Corrected");
    expect(certificateEventLabel("CORRECTED", "unlocked")).toBe("Signer unlocked");
    expect(certificateEventLabel("CORRECTED", "email")).toBe("Signer email corrected");
    expect(certificateEventLabel("CORRECTED", "expiry_changed")).toBe("Expiry date changed");
    expect(certificateEventLabel("CORRECTED", "reminders_changed")).toBe("Reminder settings changed");
  });

  it("reads Draft edited for a pre-send change and keeps Corrected for a change after sending", () => {
    expect(certificateEventLabel("CORRECTED", "fields", true)).toBe("Draft edited");
    expect(certificateEventLabel("CORRECTED", "fields", false)).toBe("Corrected");
    expect(certificateEventLabel("CREATED", null, true)).toBe("Envelope created");
  });

  it("labels a resent signing link", () => {
    expect(certificateEventLabel("LINK_RESENT")).toBe("Signing link sent again");
  });
});

describe("a signing from Oakportal with saved pictures", () => {
  it("names what was saved: the signature, or only the initials", () => {
    const label = (access: { savedSignature?: true; savedInitials?: true }) => certificateEventLabel("SIGNED", null, false, false, access);
    expect(label({ savedSignature: true })).toBe("Signed with saved signature");
    expect(label({ savedSignature: true, savedInitials: true })).toBe("Signed with saved signature");
    expect(label({ savedInitials: true })).toBe("Signed with saved initials");
    expect(label({})).toBe("Signed");
  });
});
