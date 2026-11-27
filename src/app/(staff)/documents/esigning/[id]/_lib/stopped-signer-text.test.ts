import { describe, expect, it } from "vitest";
import { stoppedSignerText } from "./stopped-signer-text";

describe("stoppedSignerText", () => {
  it("words each stopped case exactly", () => {
    expect(stoppedSignerText("NOTIFIED", "VOIDED")).toBe("Link no longer works");
    expect(stoppedSignerText("VIEWED", "EXPIRED")).toBe("Link expired");
    expect(stoppedSignerText("NOTIFIED", "DECLINED")).toBe("Signing closed");
    expect(stoppedSignerText("QUEUED", "DECLINED")).toBe("Not sent yet");
    expect(stoppedSignerText("QUEUED", "EXPIRED")).toBe("Not sent yet");
  });
  it("says nothing for live envelopes or finished signers", () => {
    expect(stoppedSignerText("NOTIFIED", "SENT")).toBeNull();
    expect(stoppedSignerText("SIGNED", "VOIDED")).toBeNull();
    expect(stoppedSignerText("DECLINED", "DECLINED")).toBeNull();
  });
});
