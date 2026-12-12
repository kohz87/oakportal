import { describe, expect, it } from "vitest";
import { buildCompletionMail } from "./build-completion-mail";
import { buildDeclinedMail } from "./build-declined-mail";
import { buildInvitationMail } from "./build-invitation-mail";
import { buildLastReminderMail } from "./build-last-reminder-mail";
import { buildReminderMail } from "./build-reminder-mail";
import { buildYourTurnMail } from "./build-your-turn-mail";
import type { MailSender } from "./mail-types";

const sender: MailSender = { senderName: "Priya Nair", firmName: "Kopi & Co" };
const bare: MailSender = { senderName: null, firmName: "Kopi & Co" };
const link = "https://sign.kopi.example/s/abc&def";
const expiresAt = new Date("2026-12-15T06:00:00Z");
const tricky = '<b>"x"&';

function linkInput(extra: Partial<{ expiresAt: Date | null; sender: MailSender; recipientName: string; title: string }> = {}) {
  return { title: "Share transfer 2026", recipientName: "Mei Ling", link, expiresAt, sender, ...extra };
}

function allMails(who: MailSender = sender) {
  return [
    buildInvitationMail({ ...linkInput({ sender: who }), subject: null, message: "Please review the transfer." }),
    buildYourTurnMail({ ...linkInput({ sender: who }), subject: null, message: null }),
    buildReminderMail(linkInput({ sender: who })),
    buildLastReminderMail(linkInput({ sender: who })),
    buildCompletionMail({
      title: "Share transfer 2026",
      certificateId: "CERT1",
      recipientName: "Mei Ling",
      documentCount: 1,
      links: [{ label: "Share transfer.pdf", url: link }],
      checkUrl: "https://sign.kopi.example/verify/CERT1",
      linksExpireAt: expiresAt,
      sender: who,
    }),
    buildDeclinedMail({ title: "Share transfer 2026", signerName: "Mei Ling", reason: "Wrong figures", recipientName: "Priya", firmName: who.firmName }),
  ];
}

describe("e-signing mail builders", () => {
  it("returns subject, text and html, with the intent in the first line", () => {
    const [invite, turn, reminder, last, completion, declined] = allMails();
    for (const mail of [invite, turn, reminder, last, completion, declined]) {
      expect(mail.subject).not.toBe("");
      expect(mail.text).not.toBe("");
      expect(mail.html).toContain("<table");
    }
    expect(invite.text.split("\n\n")[0]).toContain("asks you to sign");
    expect(turn.text.split("\n\n")[0]).toContain("it is now your turn to sign");
    expect(reminder.text.split("\n\n")[0]).toContain("this is a reminder to sign");
    expect(last.text.split("\n\n")[0]).toContain("expires soon");
    expect(completion.text.split("\n\n")[0]).toContain("is complete");
    expect(declined.text.split("\n\n")[0]).toContain("declined to sign");
  });

  it("keeps a custom subject and message for the invitation and your turn only", () => {
    const invite = buildInvitationMail({ ...linkInput(), subject: "Please read: Share", message: "Thanks for your time." });
    expect(invite.subject).toBe("Please read: Share");
    expect(invite.text).toContain("Thanks for your time.");
    const turn = buildYourTurnMail({ ...linkInput(), subject: "Custom turn", message: "Go ahead." });
    expect(turn.subject).toBe("Custom turn");
    expect(turn.text).toContain("Go ahead.");
    const reminder = buildReminderMail(linkInput());
    expect(reminder.subject).toBe("Reminder: please sign Share transfer 2026");
    const last = buildLastReminderMail(linkInput());
    expect(last.subject).toBe("Reminder: Share transfer 2026 expires soon");
  });

  it("escapes names, titles, messages and reasons in html and keeps them raw in text", () => {
    const invite = buildInvitationMail({ ...linkInput({ recipientName: tricky, title: tricky }), subject: null, message: tricky });
    expect(invite.html).toContain("&lt;b&gt;&quot;x&quot;&amp;");
    expect(invite.html).not.toContain("<b>");
    expect(invite.text).toContain(tricky);
    const declined = buildDeclinedMail({ title: "T", signerName: "S", reason: tricky, recipientName: "R", firmName: "F" });
    expect(declined.html).toContain("&lt;b&gt;&quot;x&quot;&amp;");
    expect(declined.text).toContain("Reason given: " + tricky);
  });

  it("shows the deadline in Singapore time, and no deadline line without an expiry", () => {
    expect(buildInvitationMail({ ...linkInput(), subject: null, message: null }).text).toContain("Sign by 15 Dec 2026, 14:00 SGT");
    expect(buildInvitationMail({ ...linkInput({ expiresAt: null }), subject: null, message: null }).text).not.toContain("Sign by");
  });

  it("warns not to forward link mails only, and puts the link alone on a text line once as the button", () => {
    const invite = buildInvitationMail({ ...linkInput(), subject: null, message: null });
    expect(invite.text).toContain("do not forward");
    expect(invite.text.split("\n")).toContain(link);
    expect(invite.html.split('href="' + "https://sign.kopi.example/s/abc&amp;def" + '"').length - 1).toBe(1);
    expect(buildDeclinedMail({ title: "T", signerName: "S", reason: "R", recipientName: "Rec", firmName: "F" }).text).not.toContain("do not forward");
  });

  it("uses one completion wording for one document and another for several, and no button without links", () => {
    const one = buildCompletionMail({ title: "T", certificateId: "C", recipientName: null, documentCount: 1, links: [], checkUrl: null, linksExpireAt: null, sender });
    expect(one.text).toContain("the document is fully signed");
    expect(one.html).not.toContain("<a");
    expect(one.text).not.toContain("do not forward");
    const three = buildCompletionMail({ title: "T", certificateId: "C", recipientName: null, documentCount: 3, links: [], checkUrl: null, linksExpireAt: null, sender });
    expect(three.text).toContain("the 3 documents are fully signed");
  });

  it("contains no image, style, script or remote url() in any html", () => {
    for (const mail of allMails()) {
      for (const bad of ["<img", "<style", "<script", "url("]) expect(mail.html).not.toContain(bad);
    }
  });

  it("lets the table shrink on a narrow screen and breaks the long link lines", () => {
    for (const mail of allMails()) {
      expect(mail.html).toContain('width="600"');
      expect(mail.html).toContain("width:100%;max-width:600px");
    }
    expect(buildInvitationMail({ ...linkInput(), subject: null, message: null }).html).toContain("word-break:break-all");
  });

  it("breaks only the printed address anywhere, not the words around it", () => {
    for (const mail of allMails()) {
      // Each element that may break anywhere holds an address and nothing else.
      for (const [, inside] of mail.html.matchAll(/<\w+[^>]*word-break:break-all[^>]*>([^<]*)/g)) expect(inside!.startsWith("https://")).toBe(true);
    }
    expect(buildReminderMail(linkInput()).html).toMatch(/word-break:break-all[^>]*>https:/);
  });

  it("says when the download links could not be made, and whom to ask", () => {
    const completion = (extra: { linksUnavailable?: boolean; sender?: MailSender }) =>
      buildCompletionMail({
        title: "T", certificateId: "C", recipientName: null, documentCount: 1, links: [{ label: "T.pdf", url: link }],
        checkUrl: "https://sign.kopi.example/verify/C", linksExpireAt: expiresAt, sender, ...extra,
      });
    const named = completion({ linksUnavailable: true, sender: { senderName: "Arun Nair", firmName: "Kopi & Co" } });
    expect(named.text).toContain("The download links could not be made. Ask Arun Nair for a copy.");
    expect(named.text).toContain("Arun Nair at Kopi & Co sent this.");
    for (const gone of ["Download T.pdf", "download links work", "do not forward"]) expect(named.text).not.toContain(gone);
    expect(named.text).toContain("Check the certificate");
    // No person to name (they left): the firm is named.
    expect(completion({ linksUnavailable: true, sender: bare }).text).toContain("Ask Kopi & Co for a copy.");
    expect(completion({ linksUnavailable: true, sender: { senderName: null, firmName: null } }).text).toContain("Ask the sender for a copy.");
    const usual = completion({});
    expect(usual.text).not.toContain("could not be made");
    expect(usual.text).toContain("Download T.pdf");
  });

  it("offers the certificate check once when there is nothing to download", () => {
    const mail = buildCompletionMail({
      title: "T", certificateId: "C", recipientName: null, documentCount: 1, links: [], checkUrl: "https://sign.kopi.example/verify/C", linksExpireAt: null, sender,
    });
    expect(mail.html.split("<a ").length - 1).toBe(1);
    expect(mail.text.split("https://sign.kopi.example/verify/C").length - 1).toBe(1);
  });

  it("words a mail around a missing firm name instead of inventing one", () => {
    const nobody: MailSender = { senderName: null, firmName: null };
    const invite = buildInvitationMail({ ...linkInput({ sender: nobody }), subject: null, message: null });
    expect(invite.text).toContain("Hello Mei Ling, you are asked to sign Share transfer 2026");
    for (const mail of allMails(nobody)) {
      expect(mail.text).not.toContain("null");
      expect(mail.text).not.toContain("Your firm");
    }
  });

  it("says the firm asks when there is no sender name, and adds no email address of its own", () => {
    const invite = buildInvitationMail({ ...linkInput({ sender: bare }), subject: null, message: null });
    expect(invite.text).toContain("Kopi & Co asks you to sign Share transfer 2026");
    for (const mail of allMails(bare)) expect(mail.text).not.toContain("@");
  });
});
