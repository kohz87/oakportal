import { describe, expect, it } from "vitest";
import { ESIGN_COLORS } from "../brand-colors";
import { buildCompletionMail } from "./build-completion-mail";

const GREEN = `bgcolor="${ESIGN_COLORS.oaktree}"`;
const CHECK = "https://sign.example.test/verify/OAK-TEST-0001";

const base = {
  title: "ZZ UX TEST agreement",
  certificateId: "OAK-TEST-0001",
  recipientName: "ZZ UX TEST Signer",
  documentCount: 2,
  attached: ["A (signed).pdf", "B (signed).pdf"],
  links: [],
  certificateInside: true,
  checkUrl: CHECK,
  linksExpireAt: null,
  sender: { senderName: "ZZ UX TEST Sender", firmName: "ZZ UX TEST Firm" },
};

const withLinks = {
  ...base,
  tooLarge: true,
  attached: [],
  linksExpireAt: new Date("2026-12-15T06:00:00Z"),
  links: [
    { label: "A (signed).pdf", url: "https://sign.example.test/d/a" },
    { label: "B (signed).pdf", url: "https://sign.example.test/d/b" },
  ],
};

// Every <a> with its href, its text, and the opening tag of the cell that holds it.
function anchors(html: string) {
  const found: { href: string; text: string; cell: string }[] = [];
  for (const match of html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)) {
    const at = match.index ?? 0;
    const cellStart = html.lastIndexOf("<td", at);
    const cell = html.slice(cellStart, html.indexOf(">", cellStart) + 1);
    found.push({ href: match[1]!, text: match[2]!, cell });
  }
  return found;
}

describe("completion mail design", () => {
  it("opens with the firm name on a green band", () => {
    const { html } = buildCompletionMail(base);
    const band = html.indexOf(GREEN);
    expect(band).toBeGreaterThan(-1);
    expect(band).toBeLessThan(html.indexOf("<h1"));
    const content = html.slice(band, html.indexOf("</td>", band));
    expect(content.slice(content.indexOf(">") + 1)).toContain("ZZ UX TEST Firm");
    const noNames = buildCompletionMail({ ...base, sender: { senderName: null, firmName: null } });
    expect(noNames.html).toContain(">E-signing<");
    expect(html).toContain(`${GREEN}`);
    expect(html).toContain(">Completed<");
    expect(html).not.toContain("#15803D");
  });

  it("puts the certificate ID in its own panel with the one button", () => {
    const { html } = buildCompletionMail(base);
    expect(html).toContain(">Certificate ID<");
    expect(html).toContain(">OAK-TEST-0001<");
    expect(html).not.toContain("Certificate ID: OAK-TEST-0001");
    const idAt = html.indexOf(">OAK-TEST-0001<");
    const nameAt = html.indexOf(">B (signed).pdf<");
    const checkAt = html.indexOf(">Check the certificate<");
    expect(nameAt).toBeLessThan(idAt);
    expect(idAt).toBeLessThan(checkAt);
    expect(checkAt).toBeLessThan(html.indexOf("Best regards"));
    expect(html.match(/<a /g)).toHaveLength(1);
    const button = anchors(html)[0]!;
    expect(button.href).toBe(CHECK);
    expect(button.cell).toContain(GREEN);
  });

  it("lists each attached document in its own row", () => {
    const { html } = buildCompletionMail(base);
    // The content of every table cell, in order: each file name must be the whole content of one cell.
    const cells = [...html.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((m) => m[1]);
    const names = cells.filter((cell) => cell === "A (signed).pdf" || cell === "B (signed).pdf");
    expect(names).toEqual(["A (signed).pdf", "B (signed).pdf"]);
  });

  it("lists every download with its own link when there are several", () => {
    const { html } = buildCompletionMail(withLinks);
    const downloads = anchors(html).filter((a) => a.text === "Download");
    expect(downloads.map((a) => a.href)).toEqual(["https://sign.example.test/d/a", "https://sign.example.test/d/b"]);
    const check = anchors(html).find((a) => a.text === "Check the certificate");
    expect(check?.href).toBe(CHECK);
    for (const a of anchors(html)) expect(a.cell).not.toContain(GREEN);
    expect(html).toContain("The download links work until");
  });

  it("prints every address and names the file on each download link", () => {
    const { html } = buildCompletionMail(withLinks);
    const printed = html.replace(/<[^>]*>/g, "\n");
    for (const url of ["https://sign.example.test/d/a", "https://sign.example.test/d/b", CHECK]) expect(printed).toContain(url);
    for (const file of ["A", "B"]) {
      expect(html).toContain('aria-label="Download ' + file + ' (signed).pdf"');
      expect(html).toContain('title="Download ' + file + ' (signed).pdf"');
    }
  });

  it("keeps one big button for a single download", () => {
    const { html } = buildCompletionMail({ ...withLinks, links: [withLinks.links[0]!] });
    const download = anchors(html).find((a) => a.text === "Download A (signed).pdf");
    expect(download?.href).toBe("https://sign.example.test/d/a");
    expect(download?.cell).toContain(GREEN);
    const check = anchors(html).find((a) => a.text === "Check the certificate");
    expect(check?.cell).not.toContain(GREEN);
  });

  it("has no button or link without a check address", () => {
    const { html } = buildCompletionMail({ ...base, checkUrl: null });
    expect(html).not.toContain("<a ");
    expect(html).toContain(">Certificate ID<");
    expect(html).toContain(">OAK-TEST-0001<");
  });

  it("escapes names", () => {
    const hostile = "<b>\"x\"&";
    const { html } = buildCompletionMail({
      ...base,
      attached: [hostile, "B (signed).pdf"],
      documentCount: 2,
      sender: { senderName: null, firmName: hostile },
    });
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;b&gt;");
  });

  it("keeps the text part as it was", () => {
    const { text } = buildCompletionMail(base);
    expect(text).toBe(
      "Hello ZZ UX TEST Signer, ZZ UX TEST agreement is complete: the 2 documents are fully signed.\n\nCertificate ID: OAK-TEST-0001\n\nAttached, with the certificate of completion as the last pages of each:\n- A (signed).pdf\n- B (signed).pdf\n\nCheck the certificate:\nhttps://sign.example.test/verify/OAK-TEST-0001\n\nBest regards,\nZZ UX TEST Firm E-signing\n\nQuestions? Reply to this email. ZZ UX TEST Sender at ZZ UX TEST Firm sent this.",
    );
  });
});
