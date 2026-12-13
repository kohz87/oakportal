import { describe, expect, it } from "vitest";
import { resolveNewExpiry } from "@/server/esigning/resolve-new-expiry";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { expiryPreviewText } from "./expiry-preview-text";

const current = new Date("2026-12-15T02:15:00Z");
const now = new Date("2026-12-12T03:00:00Z");

describe("expiryPreviewText", () => {
  it("gives a day count its own date and time, counted from the current expiry, never 23:59", () => {
    expect(expiryPreviewText("7", current, now)).toMatch(/^New expiry: 22 Dec 2026, 10:15/);
    expect(expiryPreviewText("14", null, now)).toMatch(/^New expiry: 26 Dec 2026, 11:00/);
  });

  it("shows the time the service will store, with and without a current expiry", () => {
    const today = new Date("2026-12-12T08:00:00Z");
    for (const from of [current, today, null]) {
      for (const days of [7, 14, 30] as const) {
        const stored = resolveNewExpiry({ kind: "days", days }, from, now);
        expect(expiryPreviewText(`${days}`, from, now)).toBe("New expiry: " + formatDateTimeSgt(stored!));
      }
    }
  });

  it("speaks of 23:59 only for a picked date, and says when there will be no expiry", () => {
    expect(expiryPreviewText("date", current, now)).toContain("23:59");
    expect(expiryPreviewText("never", current, now)).toBe("Links will not expire.");
    expect(expiryPreviewText("keep", current, now)).toBeNull();
  });
});
