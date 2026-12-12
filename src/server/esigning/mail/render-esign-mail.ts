import { escapeHtml } from "@/lib/templates/escape-html";
import type { MailSender } from "./mail-types";
import { senderLabel } from "./sender-label";

// Renders the one frame every e-signing mail uses. Order: intro, paragraphs, button, extra links, deadline, forward warning, help.
// The text part and the HTML part come from the same parts, so they say the same things.
export function renderEsignMail(parts: {
  intro: string;
  paragraphs: string[];
  button: { label: string; url: string } | null;
  extraLinks?: { label: string; url: string }[];
  deadline: string | null;
  personalLink: boolean;
  sender: MailSender;
}): { text: string; html: string } {
  const forward = "Please do not forward this email. The link is for you only.";
  const { senderName, firmName } = parts.sender;
  const help = senderName
    ? "Questions? Reply to this email. " + senderLabel(parts.sender) + " sent this."
    : "Questions? Reply to this email" + (firmName ? " to reach " + firmName : "") + ".";
  const extraLinks = parts.extraLinks ?? [];

  // Plain text: blank-line separated blocks, with each address alone on its own line.
  const blocks: string[] = [parts.intro, ...parts.paragraphs];
  if (parts.button) blocks.push(parts.button.label + ":\n" + parts.button.url);
  if (extraLinks.length > 0) blocks.push(extraLinks.map((link) => "- " + link.label + ": " + link.url).join("\n"));
  if (parts.deadline) blocks.push(parts.deadline);
  if (parts.personalLink) blocks.push(forward);
  blocks.push(help);
  const text = blocks.join("\n\n");

  // HTML: one table, 600px at most and narrower on a phone (the width attribute is for Outlook), inline styles, no images, no
  // remote resources. Every value is escaped before it is placed. A printed address (and only the address, not the words around
  // it) may break anywhere, so a long one cannot stretch the table.
  const wrap = "word-break:break-all;overflow-wrap:anywhere;";
  const address = (url: string) => '<span style="' + wrap + '">' + escapeHtml(url) + "</span>";
  const inline = (value: string) => escapeHtml(value).replace(/\r\n?|\n/g, "<br>");
  const para = (value: string) => '<p style="margin:0 0 16px;">' + inline(value) + "</p>";
  const button = (label: string, url: string) =>
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;"><tr>' +
    '<td bgcolor="#1f4d3f" style="border-radius:4px;padding:12px 22px;">' +
    '<a href="' + escapeHtml(url) + '" style="color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;text-decoration:none;">' +
    escapeHtml(label) + "</a></td></tr></table>" +
    '<p style="margin:0 0 16px;font-size:13px;color:#555555;">If the button does not work, copy this address:<br>' + address(url) + "</p>";
  const body = [
    para(parts.intro),
    ...parts.paragraphs.map(para),
    parts.button ? button(parts.button.label, parts.button.url) : "",
    ...extraLinks.map(
      (link) => '<p style="margin:0 0 16px;">' + escapeHtml(link.label) + ': <a href="' + escapeHtml(link.url) + '">' + address(link.url) + "</a></p>",
    ),
    parts.deadline ? para(parts.deadline) : "",
    parts.personalLink ? para(forward) : "",
    '<p style="margin:24px 0 0;font-size:13px;color:#555555;">' + inline(help) + "</p>",
  ].join("");
  const html =
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;">' +
    '<tr><td style="padding:28px 32px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a;">' +
    body +
    "</td></tr></table>";
  return { text, html };
}
