import { describe, expect, it } from "vitest";
import { COMMUNICATION_CHANNELS } from "@/server/communication/schemas";
import { channelSlug } from "./channel-slug";

describe("channelSlug", () => {
  it("writes channels as plain words for the address", () => {
    expect(channelSlug("EMAIL_CHANNEL")).toBe("email");
    expect(channelSlug("PORTAL_MESSAGE_CHANNEL")).toBe("portal-message");
    expect(channelSlug("SMS_CHANNEL")).toBe("sms");
    expect(channelSlug("CALL")).toBe("call");
  });
  it("gives every channel its own slug, with no code in it", () => {
    const slugs = COMMUNICATION_CHANNELS.map(channelSlug);
    expect(new Set(slugs).size).toBe(COMMUNICATION_CHANNELS.length);
    for (const slug of slugs) expect(slug).not.toMatch(/[A-Z_]/);
  });
});
