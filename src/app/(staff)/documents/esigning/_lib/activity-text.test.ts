import { describe, expect, it } from "vitest";
import { activityText } from "./activity-text";

const at = new Date("2026-12-11T02:00:00Z");
const activity = (extra: Record<string, unknown>) =>
  ({
    action: "VIEWED",
    change: null,
    name: "Ken Lim",
    at,
    ...extra,
  }) as Parameters<typeof activityText>[0];

describe("activityText", () => {
  it("says who viewed or was reminded", () => {
    expect(activityText(activity({ action: "VIEWED" }))).toBe(
      "Viewed by Ken Lim",
    );
    expect(activityText(activity({ action: "REMINDER_SENT" }))).toBe(
      "Reminder sent to Ken Lim",
    );
  });

  it("says a shared link was created for someone, not sent to them", () => {
    expect(activityText(activity({ action: "SENT", shared: true }))).toBe(
      "Signing link created for Ken Lim",
    );
  });

  it("says no email went where email is not set up", () => {
    expect(
      activityText(activity({ action: "REMINDER_SENT", notEmailed: true })),
    ).toBe("Reminder not emailed: email is not set up here (Ken Lim)");
  });

  it("does not overstate an invitation that only may have gone out, or one that failed", () => {
    expect(
      activityText(
        activity({ action: "EMAIL_SENT", mail: "invite", maybeSent: true }),
      ),
    ).toBe("Invitation email may have been sent to Ken Lim");
    expect(
      activityText(activity({ action: "EMAIL_FAILED", mail: "invite" })),
    ).toBe("Invitation email could not be sent to Ken Lim");
  });

  it("says an older handed-over link was given to staff, not sent", () => {
    expect(
      activityText(activity({ action: "LINK_RESENT", handedOver: true })),
    ).toBe("Link given to staff for Ken Lim");
  });

  it("says whose access code was locked, not that the signer locked it", () => {
    expect(activityText(activity({ action: "ACCESS_CODE_LOCKED" }))).toBe(
      "Access code locked for Ken Lim",
    );
  });

  it("names the recipient of a manual invitation sent by staff", () => {
    expect(
      activityText(
        activity({
          action: "MANUAL_REMINDER_SENT",
          invitation: true,
          name: "Mei Ling Tan",
        }),
      ),
    ).toContain("Invitation sent by staff to Mei Ling Tan");
  });
});
