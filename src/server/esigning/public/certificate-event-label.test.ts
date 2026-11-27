import { describe, expect, it } from "vitest";
import { certificateEventLabel } from "./certificate-event-label";

describe("certificate event wording", () => {
  it("reads Signer unlocked for a staff unlock and Corrected for a draft correction", () => {
    expect(certificateEventLabel("CORRECTED")).toBe("Corrected");
    expect(certificateEventLabel("CORRECTED", "unlocked")).toBe("Signer unlocked");
    expect(certificateEventLabel("CORRECTED", "email")).toBe("Signer email corrected");
  });

  it("labels a resent signing link", () => {
    expect(certificateEventLabel("LINK_RESENT")).toBe("Signing link sent again");
  });
});
