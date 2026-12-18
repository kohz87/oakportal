// Writes sample certificates and e-signing mails for review. Off unless SAMPLES_DIR is set, e.g.
// SAMPLES_DIR=tests/output/esign TZ=Asia/Singapore npx vitest run src/server/esigning/write-esign-samples.test.ts
// Every name, address and ID is made up; the links are example addresses.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, degrees } from "pdf-lib";
import { describe, it } from "vitest";
import type { FontReport } from "@/lib/pdf-fonts";
import { buildAccessCodeMail } from "./mail/build-access-code-mail";
import { buildCompletionMail } from "./mail/build-completion-mail";
import { buildDeclinedMail } from "./mail/build-declined-mail";
import { buildInvitationMail } from "./mail/build-invitation-mail";
import { buildLastReminderMail } from "./mail/build-last-reminder-mail";
import { buildReminderMail } from "./mail/build-reminder-mail";
import { buildYourTurnMail } from "./mail/build-your-turn-mail";
import type { MailSender } from "./mail/mail-types";
import { buildCertificateInput } from "./public/build-certificate-input";
import { buildCertificatePdf, type CertificateInput } from "./public/build-certificate-pdf";
import type { CompletionBundle } from "./public/load-completion-bundle";
import { stampSignedPdf } from "./public/stamp-signed-pdf";

const DIR = process.env.SAMPLES_DIR ?? "";
const LINK = "https://sign.example.test/s/SAMPLE-TOKEN";
const VERIFY = "https://sign.example.test/verify/CERT-SAMPLE";
const DOWNLOAD = "https://sign.example.test/verify/CERT-SAMPLE/download?a=sample&x=0&s=sample";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const at = new Date("2026-12-01T02:00:00Z");
const expiresAt = new Date("2026-12-15T06:00:00Z");
const sender: MailSender = { senderName: "ZZ UX TEST Sender", firmName: "ZZ UX TEST Firm" };
const linkInput = { title: "ZZ UX TEST services agreement", recipientName: "ZZ UX TEST Signer", link: LINK, expiresAt, sender };

// A bundle with two signers and one CC person who has no name (only the part of the email before "@").
function sampleBundle(): CompletionBundle {
  const signed = { viewedAt: at, consentedAt: at, signedAt: at, signedIp: "203.0.113.10", consentIp: "203.0.113.10", signedUserAgent: UA, consentUserAgent: UA };
  const recipient = (fields: Record<string, unknown>) => ({ role: null, removedAt: null, requiresAccessCode: false, ...fields });
  return {
    envelope: { title: "ZZ UX TEST services agreement", certificateId: "CERT-SAMPLE", deliveryMethod: "EMAIL" },
    companyName: "ZZ UX TEST Holdings Pte Ltd",
    documents: [
      { id: "d1", fileName: "ZZ UX TEST agreement.pdf", visibility: "ALL", pageCount: 3, originalHash: "a".repeat(64) },
      { id: "d2", fileName: "ZZ UX TEST schedule.pdf", visibility: "ALL", pageCount: 1, originalHash: "b".repeat(64) },
    ],
    recipients: [
      recipient({ id: "r1", name: "ZZ UX TEST Signer One", email: "signer.one@example.test", type: "SIGNER", ...signed }),
      recipient({ id: "r2", name: "ZZ UX TEST Signer Two", role: "Director", email: "signer.two@example.test", type: "SIGNER", ...signed }),
      recipient({
        id: "r3", name: "zz.ux.copy", email: "zz.ux.copy@example.test", type: "CC",
        viewedAt: null, consentedAt: null, signedAt: null, signedIp: null, consentIp: null, signedUserAgent: null, consentUserAgent: null,
      }),
    ],
    events: [],
  } as unknown as CompletionBundle;
}

// Ten signers, ten documents and 120 events: the layout at its limits.
function longCertificate(): CertificateInput {
  const hash = (n: number, c: string) => (n.toString(16).padStart(2, "0") + c).repeat(32).slice(0, 64);
  return {
    title: "ZZ UX TEST long envelope",
    certificateId: "CERT-SAMPLE",
    completedAt: new Date(at.getTime() + 3600000),
    companyName: "ZZ UX TEST Holdings Pte Ltd",
    firmName: "ZZ UX TEST Firm",
    verifyUrl: VERIFY,
    documents: Array.from({ length: 10 }, (_, i) => ({
      fileName: "Document " + String(i + 1).padStart(2, "0") + " - services agreement.pdf",
      pageCount: 3,
      originalSha256: hash(i + 1, "a"),
      signedSha256: hash(i + 1, "b"),
    })),
    signers: Array.from({ length: 10 }, (_, i) => ({
      name: "ZZ UX TEST Signer " + String(i + 1).padStart(2, "0"),
      role: null,
      email: "signer" + String(i + 1).padStart(2, "0") + "@example.test",
      type: "SIGNER",
      accessLabel: "Email link",
      viewedAt: new Date(at.getTime() + i * 60000),
      consentedAt: new Date(at.getTime() + i * 60000 + 1000),
      signedAt: new Date(at.getTime() + i * 60000 + 2000),
      consentIp: "203.0.113." + (i + 1),
      consentUserAgent: UA,
      ip: "203.0.113." + (i + 1),
      userAgent: UA,
    })),
    events: Array.from({ length: 120 }, (_, i) => ({
      at: new Date(at.getTime() + i * 30000),
      label: ["Viewed", "Signed", "Reminder sent"][i % 3]!,
      who: "ZZ UX TEST Signer " + String((i % 10) + 1).padStart(2, "0"),
      ip: i % 3 === 1 ? "203.0.113." + ((i % 10) + 1) : null,
    })),
  };
}

// Four names in four scripts (made up), with a role where one reads well.
function nameCertificate(): CertificateInput {
  const names = ["ZZ UX TEST سمير", "ZZ UX TEST काल्पनिक", "ZZ UX TEST 虚构明", "ZZ UX TEST 架空太郎"];
  const base = longCertificate();
  return {
    ...base,
    title: "ZZ UX TEST names envelope",
    events: [],
    signers: names.map((name, i) => ({ ...base.signers[i]!, name, role: i === 0 ? "Director" : null })),
  };
}

// An upright page and a turned one, stamped with the certificate ID as a signed document is.
async function signedPages(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595.28, 841.89]);
  doc.addPage([595.28, 841.89]).setRotation(degrees(90));
  return stampSignedPdf(await doc.save(), [], undefined, "CERT-SAMPLE");
}

function write(name: string, bytes: Uint8Array | string, ext: string): void {
  writeFileSync(path.join(DIR, name + ext), bytes);
}

// The mail's HTML fragment in a page with the viewport set, so it can be opened and looked at on its own.
function page(fragment: string): string {
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + fragment;
}

function writeMail(name: string, mail: { html: string; text: string }): void {
  write(name, page(mail.html), ".html");
  write(name, mail.text, ".txt");
}

// Attached files, several downloads and one download, each at desktop width, at phone width and inverted (a rough stand-in for a dark mail client).
const REVIEW = page(
  ["completion", "completion-links", "completion-long-links", "completion-links-long"]
    .map((name) =>
      '<h2>' + name + '</h2><div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;">' +
      [[600, ""], [390, ""], [390, "filter:invert(1) hue-rotate(180deg);"]]
        .map(([width, style]) => '<iframe src="' + name + '.html" width="' + width + '" height="900" style="border:1px solid;' + style + '"></iframe>')
        .join("") +
      "</div>",
    )
    .join(""),
);

describe.skipIf(!process.env.SAMPLES_DIR)("write e-signing samples", () => {
  it("writes the certificates and the e-signing mails", async () => {
    mkdirSync(DIR, { recursive: true });
    const report: FontReport = { unsupported: new Set() };
    const fingerprints = [{ documentId: "d1", signedSha256: "c".repeat(64) }, { documentId: "d2", signedSha256: "d".repeat(64) }];
    const certificate = buildCertificateInput(sampleBundle(), fingerprints, at, VERIFY, sender.firmName);
    write("certificate", await buildCertificatePdf(certificate, report), ".pdf");
    write("certificate-10x10", await buildCertificatePdf(longCertificate(), report), ".pdf");
    write("certificate-names", await buildCertificatePdf(nameCertificate(), report), ".pdf");

    write("signed-page-id", await signedPages(), ".pdf");

    const invitation = { ...linkInput, subject: null, message: "Please review the agreement before Friday." };
    writeMail("invitation", buildInvitationMail(invitation));
    writeMail("your-turn", buildYourTurnMail({ ...invitation, message: null }));
    writeMail("reminder", buildReminderMail(linkInput));
    writeMail("last-reminder", buildLastReminderMail(linkInput));
    const completed = {
      title: "ZZ UX TEST services agreement",
      certificateId: "CERT-SAMPLE",
      recipientName: "ZZ UX TEST Signer One",
      documentCount: 2,
      attached: ["ZZ UX TEST agreement.pdf", "ZZ UX TEST schedule.pdf"],
      certificateInside: true,
      links: [] as { label: string; url: string }[],
      checkUrl: VERIFY,
      linksExpireAt: null,
      sender,
    };
    writeMail("completion", buildCompletionMail(completed));
    writeMail("completion-links", buildCompletionMail({
      ...completed,
      attached: [],
      tooLarge: true,
      links: [{ label: "ZZ UX TEST agreement.pdf", url: DOWNLOAD }, { label: "ZZ UX TEST schedule.pdf", url: DOWNLOAD }],
      linksExpireAt: expiresAt,
    }));
    const longName = "ZZ_UX_TEST_" + "annual_return_and_financial_statements_".repeat(3) + "final.pdf";
    writeMail("completion-long", buildCompletionMail({ ...completed, attached: [longName], tooLarge: false }));
    writeMail("completion-long-links", buildCompletionMail({ ...completed, attached: [], tooLarge: true, links: [{ label: longName, url: DOWNLOAD }], linksExpireAt: expiresAt }));
    writeMail("completion-links-long", buildCompletionMail({
      ...completed,
      attached: [],
      tooLarge: true,
      links: [{ label: longName, url: DOWNLOAD }, { label: "ZZ UX TEST schedule.pdf", url: DOWNLOAD }],
      linksExpireAt: expiresAt,
    }));
    write("completion-review", REVIEW, ".html");
    writeMail("declined", buildDeclinedMail({
      title: "ZZ UX TEST services agreement",
      signerName: "ZZ UX TEST Signer Two",
      reason: "The figures are wrong.",
      recipientName: "ZZ UX TEST Sender",
      firmName: sender.firmName,
    }));
    writeMail("access-code", buildAccessCodeMail({ code: "123456", firmName: sender.firmName }));
    if (report.unsupported.size > 0) throw new Error("Characters with no font in the samples: " + [...report.unsupported].join(" "));
  });
});
