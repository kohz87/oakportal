import { describe, expect, it } from "vitest";
import { buildAccessCodeMail } from "./build-access-code-mail";
import { buildDeclinedMail } from "./build-declined-mail";
import { buildInvitationMail } from "./build-invitation-mail";
import { buildLastReminderMail } from "./build-last-reminder-mail";
import { buildReminderMail } from "./build-reminder-mail";
import { buildYourTurnMail } from "./build-your-turn-mail";

// One paragraph or table row per line, so a failure shows what changed; the footer's year is left out.
const readable = (mail: { html: string; text: string }) =>
  mail.html.replace(/© \d{4} /, "© YEAR ").replace(/<\/(tr|p|h1|div)>/g, "$&\n") + "\n\n----- text -----\n\n" + mail.text;
const sender = { senderName: "ZZ UX TEST Sender", firmName: "ZZ UX TEST Firm" };
const link = {
  title: "ZZ UX TEST agreement",
  recipientName: "ZZ UX TEST Signer",
  link: "https://sign.example.test/s/SAMPLE",
  expiresAt: new Date("2026-12-15T06:00:00Z"),
  sender,
};

describe("other e-signing mails", () => {
  it("leaves the other e-signing mails exactly as they were", () => {
    expect(readable(buildInvitationMail({ ...link, subject: null, message: "ZZ UX TEST message" }))).toMatchSnapshot();
    expect(readable(buildYourTurnMail({ ...link, subject: null, message: null }))).toMatchSnapshot();
    expect(readable(buildReminderMail(link))).toMatchSnapshot();
    expect(readable(buildLastReminderMail(link))).toMatchSnapshot();
    const declined = buildDeclinedMail({
      title: "ZZ UX TEST agreement",
      signerName: "ZZ UX TEST Signer",
      reason: "ZZ UX TEST reason",
      recipientName: "ZZ UX TEST Sender",
      firmName: "ZZ UX TEST Firm",
    });
    expect(readable(declined)).toMatchSnapshot();
    expect(readable(buildAccessCodeMail({ code: "123456", firmName: "ZZ UX TEST Firm" }))).toMatchSnapshot();
  });
});
