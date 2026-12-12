import { describe, expect, it } from "vitest";
import { eventLabel } from "./envelope-event-label";
import { artifactKindLabel } from "./artifact-kind-label";

describe("envelope wording", () => {
  it("names each audit action, and shows unknown actions as they are", () => {
    expect(eventLabel("SENT")).toBe("Link sent");
    expect(eventLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
  });

  it("shows a staff unlock as Signer unlocked, not as a draft change", () => {
    expect(eventLabel("CORRECTED")).toBe("Draft changed");
    expect(eventLabel("CORRECTED", "unlocked")).toBe("Signer unlocked");
    expect(eventLabel("CORRECTED", "email")).toBe("Signer email corrected");
  });

  it("names each issued artifact kind", () => {
    expect(artifactKindLabel("CERTIFICATE")).toBe("Certificate of completion");
    expect(artifactKindLabel("PACKAGE_DOCUMENTS")).toBe("All signed documents in one PDF");
  });
  it("words the completion email outcomes, never as the invitation", () => {
    expect(eventLabel("EMAIL_SENT", null, "completion")).toBe("Completion email sent");
    expect(eventLabel("EMAIL_SENT", null, "completion", true)).toBe("Completion email may have been sent");
    expect(eventLabel("EMAIL_SENT", null, "completion", false, false, false, true)).toBe("Completion email kept in the local outbox");
    expect(eventLabel("EMAIL_FAILED", null, "completion")).toBe("Completion email could not be sent");
  });

  it("names a reminder or resend that was in fact the invitation as the invitation", () => {
    const label = (action: string, mail: "reminder" | null = null, maybeSent = false, notEmailed = false) =>
      eventLabel(action, null, mail, maybeSent, notEmailed, true);
    expect(label("MANUAL_REMINDER_SENT")).toBe("Invitation sent by staff");
    expect(label("REMINDER_SENT")).toBe("Invitation sent");
    expect(label("EMAIL_FAILED", "reminder")).toBe("Invitation email could not be sent");
    expect(label("MANUAL_REMINDER_SENT", null, true)).toBe("Invitation email may have been sent");
    expect(label("REMINDER_SENT", null, false, true)).toBe("No invitation email: email is not set up here");
  });
  it("tells the three mail outcomes apart", () => {
    expect(eventLabel("MANUAL_REMINDER_SENT", null, null, false)).toBe("Reminder sent by staff");
    expect(eventLabel("EMAIL_FAILED", null, "invite")).toBe("Invitation email could not be sent");
    expect(eventLabel("EMAIL_FAILED", null, "reminder")).toBe("Reminder email could not be sent");
    expect(eventLabel("EMAIL_FAILED", null, "resend")).toBe("Signing link email could not be sent");
    expect(eventLabel("EMAIL_SENT", null, "invite", true)).toBe("Invitation email may have been sent");
    expect(eventLabel("MANUAL_REMINDER_SENT", null, null, true)).toBe("Reminder by staff may have been sent");
    expect(eventLabel("EXPIRY_REMINDER_SENT", null, null, true)).toBe("Reminder before expiry may have been sent");
  });
  it("words the decline notice and the completion mail without links by their own mail, never as an invitation", () => {
    expect(eventLabel("EMAIL_SENT", null, "decline")).toBe("Decline notice sent to the sender");
    expect(eventLabel("EMAIL_SENT", null, "decline", true)).toBe("Decline notice may have been sent");
    expect(eventLabel("EMAIL_FAILED", null, "decline")).toBe("Decline notice to the sender could not be sent");
    expect(eventLabel("EMAIL_SENT", null, "completion-no-links")).toBe("Completion email sent without download links: no public address is set up");
    expect(eventLabel("EMAIL_SENT", null, "completion-no-links", true)).toContain("may have been sent");
    expect(eventLabel("EMAIL_FAILED", null, "completion-no-links")).toContain("no download links could be made");
  });
});
