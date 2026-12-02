import { describe, expect, it, vi } from "vitest";
import { announcePick } from "./announce-pick";

describe("announcePick", () => {
  it("sends a bubbling input event when a company is picked", () => {
    const dispatchEvent = vi.fn();
    expect(announcePick({ dispatchEvent }, "co1")).toBe(true);
    const event = dispatchEvent.mock.calls[0]?.[0] as Event;
    expect(event.type).toBe("input");
    expect(event.bubbles).toBe(true);
  });
  it("stays quiet for the empty Choose a company row and when there is no field", () => {
    const dispatchEvent = vi.fn();
    expect(announcePick({ dispatchEvent }, "")).toBe(false);
    expect(dispatchEvent).not.toHaveBeenCalled();
    expect(announcePick(null, "co1")).toBe(false);
  });
});
