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
    expect(eventLabel("EMAIL_SENT", null, "completion", false, true)).toBe("Completion email kept in the local outbox");
    expect(eventLabel("EMAIL_FAILED", null, "completion")).toBe("Completion email could not be sent");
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
});
