import { describe, expect, it } from "vitest";
import { tagTone } from "./tag-tone";
import { queueStatusTone } from "./queue-status-tone";

describe("tagTone and queueStatusTone", () => {
  it("maps tag colours and queue labels to pill tones", () => {
    expect(tagTone("PURPLE")).toBe("violet");
    expect(tagTone("GRAY")).toBe("grey");
    expect(queueStatusTone("Pending review")).toBe("amber");
    expect(queueStatusTone("Unknown")).toBe("grey");
  });
});
