import { describe, expect, it } from "vitest";
import { channelLabel } from "./channel-label";

describe("channelLabel", () => {
  it("labels every communication channel", () => {
    expect(channelLabel("EMAIL_CHANNEL")).toBe("Email");
    expect(channelLabel("PORTAL_MESSAGE_CHANNEL")).toBe("Portal message");
    expect(channelLabel("SMS_CHANNEL")).toBe("SMS");
    expect(channelLabel("CALL")).toBe("Call");
    expect(channelLabel("MEETING")).toBe("Meeting");
    expect(channelLabel("NOTE")).toBe("Note");
  });

  it("returns unknown keys unchanged", () => {
    expect(channelLabel("FAX")).toBe("FAX");
  });
});
