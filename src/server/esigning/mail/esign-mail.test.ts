import { describe, expect, it } from "vitest";
import { ESIGN_COLORS } from "../brand-colors";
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
      attached: [],
      certificateInside: false,
      tooLarge: true,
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

  const completionInput = { title: "T", certificateId: "C", recipientName: null, documentCount: 1, attached: [] as string[], links: [], certificateInside: false, checkUrl: null as string | null, linksExpireAt: null as Date | null, sender };

  it("uses one completion wording for one document and another for several, and no button with nothing to open", () => {
    const one = buildCompletionMail(completionInput);
    expect(one.text).toContain("the document is fully signed");
    expect(one.html).not.toContain("<a");
    expect(one.text).not.toContain("do not forward");
    const three = buildCompletionMail({ ...completionInput, documentCount: 3 });
    expect(three.text).toContain("the 3 documents are fully signed");
  });

  it("names the attached files and says where the certificate is", () => {
    const inside = buildCompletionMail({ ...completionInput, attached: ["A (signed).pdf"], certificateInside: true });
    expect(inside.text).toContain("Attached, with the certificate of completion as its last pages:\n- A (signed).pdf");
    expect(inside.html).toContain("A (signed).pdf");
    const both = buildCompletionMail({ ...completionInput, documentCount: 2, attached: ["A (signed).pdf", "B (signed).pdf"], certificateInside: true });
    expect(both.text).toContain("as the last pages of each:\n- A (signed).pdf\n- B (signed).pdf");
    const apart = buildCompletionMail({ ...completionInput, attached: ["A (signed).pdf", "Certificate C.pdf"] });
    expect(apart.text).toContain("Attached:\n- A (signed).pdf\n- Certificate C.pdf");
    expect(apart.text).not.toContain("too large");
    expect(apart.text).not.toContain("do not forward");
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

  it("says the files are too large and links them all, or says whom to ask when no link could be made", () => {
    const completion = (extra: { linksUnavailable?: boolean; sender?: MailSender; isSender?: boolean }) =>
      buildCompletionMail({
        ...completionInput, tooLarge: true, certificateInside: true, links: [{ label: "T.pdf", url: link }],
        checkUrl: "https://sign.kopi.example/verify/C", linksExpireAt: expiresAt, ...extra,
      });
    const named = completion({ linksUnavailable: true, sender: { senderName: "Arun Nair", firmName: "Kopi & Co" } });
    expect(named.text).toContain("The files are too large to attach, and download links could not be made. Ask Arun Nair for a copy.");
    expect(named.text).toContain("Arun Nair at Kopi & Co sent this.");
    for (const gone of ["Download T.pdf", "download links work", "do not forward"]) expect(named.text).not.toContain(gone);
    expect(named.text).toContain("Check the certificate");
    // No person to name (they left): the firm is named.
    expect(completion({ linksUnavailable: true, sender: bare }).text).toContain("Ask Kopi & Co for a copy.");
    expect(completion({ linksUnavailable: true, sender: { senderName: null, firmName: null } }).text).toContain("Ask the sender for a copy.");
    // The sender's own copy never tells them to ask themselves.
    const own = completion({ linksUnavailable: true, isSender: true }).text;
    expect(own).toContain("Download them from the envelope's page in Oakportal.");
    expect(own).not.toContain("for a copy");
    const usual = completion({});
    expect(usual.text).toContain("The files are too large to attach. Download them with the links below. The certificate of completion is its last pages.");
    expect(usual.text).toContain("Download T.pdf");
    expect(usual.text).toContain("The download links work until");
    expect(usual.text).toContain("do not forward");
  });

  it("offers the certificate check once when there is nothing to download", () => {
    const mail = buildCompletionMail({ ...completionInput, checkUrl: "https://sign.kopi.example/verify/C" });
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

describe("the shared e-signing mail layout", () => {
  const headings = [
    "You have a document to sign",
    "It is your turn to sign",
    "Still waiting for your signature",
    "Your signing link expires soon",
    "All signatures collected",
    "Signature declined",
  ];

  it("gives each mail its heading, a signature before the help line, and the firm in the footer", () => {
    allMails().forEach((mail, index) => {
      expect(mail.html).toContain(">" + headings[index] + "</h1>");
      expect(mail.html).toContain("Kopi &amp; Co · E-signing");
      const blocks = mail.text.split("\n\n");
      expect(blocks.at(-2)).toBe("Best regards,\nKopi & Co E-signing");
      expect(blocks.at(-1)).toMatch(/^Questions\? Reply to this email/);
    });
  });

  it("says just E-signing when the firm has no name", () => {
    for (const mail of allMails({ senderName: null, firmName: null })) {
      expect(mail.text).toContain("Best regards,\nE-signing");
      expect(mail.html).not.toContain("null");
    }
  });

  it("quotes the sender's message and escapes it", () => {
    const invite = buildInvitationMail({ ...linkInput(), subject: null, message: tricky });
    expect(invite.html).toMatch(/border-left:3px solid [^>]+>&lt;b&gt;/);
  });

  it("uses only the app's colours, and tables and inline styles", () => {
    const allowed = Object.values(ESIGN_COLORS) as string[];
    for (const mail of allMails()) {
      for (const colour of mail.html.match(/#[0-9a-fA-F]{6}\b/g) ?? []) expect(allowed).toContain(colour);
      expect(mail.html).not.toContain("<div class");
      expect(mail.html).toContain('role="presentation"');
    }
  });
  it("states the font in every cell, for Outlook, and lets a long name wrap", () => {
    for (const mail of allMails()) {
      const cells = [...mail.html.matchAll(/<td [^>]*style="([^"]*)"/g)];
      // The one cell without a style is inside Outlook's conditional wrapper.
      expect(cells.length).toBe(mail.html.split("<td ").length - 1);
      for (const [, style] of cells) {
        expect(style).toContain("font-family:Arial");
        expect(style).toContain("overflow-wrap:anywhere");
      }
    }
  });

  it("centres the card, with a fixed width for Outlook", () => {
    for (const mail of allMails()) {
      expect(mail.html).toContain('align="center"');
      expect(mail.html).toContain('<!--[if mso]><table role="presentation" width="600" align="center"');
    }
  });

  it("has no document box on the completion mail, and words the link expiry quietly", () => {
    const completion = allMails()[4]!;
    expect(completion.html).not.toContain(">Document</div>");
    expect(completion.html).toContain("color:" + ESIGN_COLORS.muted + ';">The download links work until');
  });

  it("sets apart only a reason the signer gave", () => {
    const declined = (reason: string) => buildDeclinedMail({ title: "T", signerName: "S", reason, recipientName: "R", firmName: "F" });
    // The reason itself sits in the red box (the "Declined" tag has the same background, so the colour alone proves nothing).
    expect(declined("Wrong figures").html).toMatch(
      new RegExp('bgcolor="' + ESIGN_COLORS.redBg + '" style="[^"]*"><div style="color:' + ESIGN_COLORS.red + ';">Reason given: Wrong figures</div>'),
    );
    const none = declined(" ");
    expect(none.text).toContain("No reason was given.");
    expect(none.html).toContain("No reason was given.");
    expect(none.html.split('bgcolor="' + ESIGN_COLORS.redBg).length).toBe(declined("x").html.split('bgcolor="' + ESIGN_COLORS.redBg).length - 1);
  });

  it("gives the dark button an edge, so it still shows where a client darkens the card", () => {
    const invite = allMails()[0]!;
    expect(invite.html).toContain("border:1px solid " + ESIGN_COLORS.faint + ";border-radius:8px");
  });

  it("says just E-signing in the footer when the firm has no name", () => {
    for (const mail of allMails({ senderName: null, firmName: null })) expect(mail.html).not.toContain("©");
  });

});
