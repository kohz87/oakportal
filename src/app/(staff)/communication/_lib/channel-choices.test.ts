import { describe, expect, it } from "vitest";
import { COMMUNICATION_CHANNELS } from "@/server/communication/schemas";
import { CHANNEL_CHOICES, LOGGABLE_CHANNEL_CHOICES } from "./channel-choices";

describe("CHANNEL_CHOICES", () => {
  it("starts on Call and offers every channel once", () => {
    expect(CHANNEL_CHOICES[0]).toEqual({ value: "CALL", label: "Call" });
    expect(CHANNEL_CHOICES.map((choice) => choice.value).sort()).toEqual([...COMMUNICATION_CHANNELS].sort());
  });
  it("offers only call, meeting and note for logging", () => {
    expect(LOGGABLE_CHANNEL_CHOICES.map((choice) => choice.value)).toEqual(["CALL", "MEETING", "NOTE"]);
  });
});
