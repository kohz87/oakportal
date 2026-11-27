import { describe, expect, it } from "vitest";
import { certificateEventLabel } from "./certificate-event-label";

describe("certificate event wording", () => {
  it("reads Signer unlocked for a staff unlock and Corrected for a draft correction", () => {
    expect(certificateEventLabel("CORRECTED")).toBe("Corrected");
    expect(certificateEventLabel("CORRECTED", "unlocked")).toBe("Signer unlocked");
    expect(certificateEventLabel("CORRECTED", "email")).toBe("Signer email corrected");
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
