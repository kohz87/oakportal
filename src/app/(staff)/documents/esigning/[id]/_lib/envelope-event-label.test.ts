import { describe, expect, it } from "vitest";
import { eventLabel } from "./envelope-event-label";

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

  it("words a new expiry and new reminder settings in plain words", () => {
    expect(eventLabel("CORRECTED", "expiry_changed")).toBe("Expiry date changed");
    expect(eventLabel("CORRECTED", "reminders_changed")).toBe("Reminder settings changed");
  });
  it("words the completion email outcomes, never as the invitation", () => {
    expect(eventLabel("EMAIL_SENT", null, "completion")).toBe("Completion email sent");
    expect(eventLabel("EMAIL_SENT", null, "completion", true)).toBe("Completion email may have been sent");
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
    expect(eventLabel("EMAIL_SENT", null, "invite")).toBe("Invitation email sent");
    expect(eventLabel("MANUAL_REMINDER_SENT", null, null, true)).toBe("Reminder by staff may have been sent");
    expect(eventLabel("EXPIRY_REMINDER_SENT", null, null, true)).toBe("Reminder before expiry may have been sent");
  });
  it("says why no completion email went to the sender", () => {
    expect(eventLabel("EMAIL_FAILED", null, "completion", false, false, false, false, { noSender: true })).toBe(
      "No completion email to the sender: that person is no longer active or has no email address",
    );
    expect(eventLabel("EMAIL_FAILED", null, "completion", false, false, false, false, { senderUnknown: true })).toBe(
      "Completion email to the sender was not sent: the sender could not be looked up",
    );
  });

  it("words the decline notice and the completion mail without links by their own mail, never as an invitation", () => {
    expect(eventLabel("EMAIL_SENT", null, "decline")).toBe("Decline notice sent to the sender");
    expect(eventLabel("EMAIL_SENT", null, "decline", true)).toBe("Decline notice may have been sent");
    expect(eventLabel("EMAIL_FAILED", null, "decline")).toBe("Decline notice to the sender was not sent");
    expect(eventLabel("EMAIL_SENT", null, "completion-no-links")).toBe("Completion email sent without download links: no public address is set up");
    expect(eventLabel("EMAIL_SENT", null, "completion-no-links", true)).toContain("may have been sent");
    expect(eventLabel("EMAIL_FAILED", null, "completion-no-links")).toBe("Completion email not sent, and no download links could be made: no public address is set up");
  });

  it("says email is not set up here for every kind of mail kept in the local outbox, never that it could not be sent", () => {
    const labels = [
      eventLabel("EMAIL_FAILED", null, "invite", false, true),
      eventLabel("REMINDER_SENT", null, null, false, true),
      eventLabel("EMAIL_FAILED", null, "completion", false, true),
      eventLabel("EMAIL_FAILED", null, "decline", false, true),
      // An older outbox completion row: written as sent, and now read as not emailed.
      eventLabel("EMAIL_SENT", null, "completion", false, true),
    ];
    for (const label of labels) {
      expect(label).toContain("email is not set up here");
      expect(label).not.toContain("could not be sent");
    }
    expect(labels[2]).toBe("No completion email: email is not set up here");
    expect(labels[3]).toBe("Decline notice not emailed: email is not set up here");
  });

  it("says a handed-over link was not sent, and why a decline notice was not", () => {
    expect(eventLabel("LINK_RESENT", null, null, false, false, false, false, { handedOver: true })).toBe("Link given to staff");
    expect(eventLabel("LINK_RESENT")).toBe("Signing link sent again");
    expect(eventLabel("EMAIL_FAILED", null, "decline", false, false, false, false, { noSender: true })).toBe("Decline notice not sent: the person who sent it is no longer active");
  });

  it("adds that a completion email had no download links", () => {
    const note = " (no download links: no public address is set up)";
    expect(eventLabel("EMAIL_SENT", null, "completion", false, false, false, true)).toBe("Completion email sent" + note);
    expect(eventLabel("EMAIL_FAILED", null, "completion", false, true, false, true)).toBe("No completion email: email is not set up here" + note);
  });

  it("says when the signer came in from Oakportal and used the saved signature", () => {
    const label = (action: string, more: { portal?: boolean; savedSignature?: boolean; savedInitials?: boolean }) => eventLabel(action, null, null, false, false, false, false, more);
    expect(label("VIEWED", { portal: true })).toBe("Opened while signed in to Oakportal");
    expect(label("CONSENTED", { portal: true })).toBe("Consent given (signed in to Oakportal)");
    expect(label("SIGNED", { portal: true })).toBe("Signature given (signed in to Oakportal)");
    expect(label("SIGNED", { portal: true, savedSignature: true })).toBe("Signed with saved signature (signed in to Oakportal)");
    expect(label("SIGNED", { portal: true, savedInitials: true })).toBe("Signed with saved initials (signed in to Oakportal)");
    expect(label("SIGNED", { portal: true, savedSignature: true, savedInitials: true })).toBe("Signed with saved signature (signed in to Oakportal)");
    expect(label("SIGNED", {})).toBe("Signed");
  });
});
