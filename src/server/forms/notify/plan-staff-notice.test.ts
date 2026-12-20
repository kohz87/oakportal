import { describe, expect, it } from "vitest";
import type { FormSettings } from "@/lib/forms/settings/form-settings";
import { planStaffNotice } from "./plan-staff-notice";

// Only the notifications part of the settings is read here; the rest is filled in as a cast so the test stays small.
function settingsWith(notifications: { enabled: boolean; completionRecipientEmails: string[]; attachmentMode?: "attachments" | "link_only" }) {
  return { notifications: { attachmentMode: "attachments", ...notifications } } as unknown as FormSettings;
}

describe("planStaffNotice", () => {
  it("sends nothing when staff have not switched the notice on, even with recipients", () => {
    const plan = planStaffNotice(settingsWith({ enabled: false, completionRecipientEmails: ["desk@example.test"] }));
    expect(plan.send).toBe(false);
  });

  it("sends to valid, trimmed, lower-cased, de-duplicated recipients only", () => {
    const plan = planStaffNotice(
      settingsWith({
        enabled: true,
        completionRecipientEmails: [" Desk@Example.test ", "desk@example.test", "not-an-address", ""],
      }),
    );
    expect(plan).toEqual({ send: true, recipients: ["desk@example.test"], mode: "attachments" });
  });

  it("never sends with no valid recipient", () => {
    expect(planStaffNotice(settingsWith({ enabled: true, completionRecipientEmails: ["bad"] })).send).toBe(false);
  });

  it("uses the link-only mode when the form asks for it", () => {
    expect(planStaffNotice(settingsWith({ enabled: true, completionRecipientEmails: ["a@example.test"], attachmentMode: "link_only" })).mode).toBe(
      "link_only",
    );
  });
});
