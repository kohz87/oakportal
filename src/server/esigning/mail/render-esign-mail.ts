import { escapeHtml } from "@/lib/templates/escape-html";
import { formatDate } from "@/lib/time/format";
import { ESIGN_COLORS as C } from "../brand-colors";
import type { MailSender } from "./mail-types";
import { senderLabel } from "./sender-label";

const TONES = { amber: [C.amber, C.amberBg], oaktree: [C.white, C.oaktree], red: [C.red, C.redBg] } as const;

// Renders the one frame every e-signing mail uses: an accent bar, a card (tag, heading, greeting, the document, the sender's
// message, files, button, warnings, signature) and a footer with the firm and the help line. The text part and the HTML part
// come from the same parts, so they say the same things. The completion mail passes `completion`, which changes the HTML only:
// a firm band, the documents as a list and the certificate ID in its own panel.
export function renderEsignMail(parts: {
  tag?: { text: string; tone: keyof typeof TONES };
  heading: string;
  /** The person greeted. intro then starts "Hello <name>, " and the HTML prints the greeting on its own line. */
  greetingName?: string | null;
  intro: string;
  /** The HTML sentence under the greeting, when it is not the rest of intro. */
  lead?: string;
  /** The envelope's title, shown in a box with the deadline. */
  document?: string | null;
  paragraphs: string[];
  /** The sender's own message, quoted. */
  message?: string;
  fileList?: { lead: string; names: string[] } | null;
  callout?: string[];
  /** Shown large in the HTML. The text part does not repeat it: intro must already say it. */
  code?: string;
  button: { label: string; url: string } | null;
  extraLinks?: { label: string; url: string }[];
  deadline: string | null;
  personalLink: boolean;
  sender: MailSender;
  /** downloads: the links of files too large to attach; empty when the files are attached or no link could be made. */
  completion?: { certificateId: string; idParagraph: string; checkUrl: string | null; downloads: { label: string; url: string }[] };
}): { text: string; html: string } {
  const forward = "Please do not forward this email. The link is for you only.";
  const { senderName, firmName } = parts.sender;
  const help = senderName
    ? "Questions? Reply to this email. " + senderLabel(parts.sender) + " sent this."
    : "Questions? Reply to this email" + (firmName ? " to reach " + firmName : "") + ".";
  const team = firmName ? firmName + " E-signing" : "E-signing";
  const extraLinks = parts.extraLinks ?? [];
  const callout = parts.callout ?? [];
  const files = parts.fileList && parts.fileList.names.length > 0 ? parts.fileList : null;

  // Plain text: blank-line separated blocks, with each address alone on its own line.
  const blocks: string[] = [parts.intro, ...parts.paragraphs];
  if (parts.message) blocks.push(parts.message);
  if (files) blocks.push([files.lead, ...files.names.map((name) => "- " + name)].join("\n"));
  if (callout.length > 0) blocks.push(callout.join("\n"));
  if (parts.button) blocks.push(parts.button.label + ":\n" + parts.button.url);
  if (extraLinks.length > 0) blocks.push(extraLinks.map((link) => "- " + link.label + ": " + link.url).join("\n"));
  if (parts.deadline) blocks.push(parts.deadline);
  if (parts.personalLink) blocks.push(forward);
  blocks.push("Best regards,\n" + team, help);
  const text = blocks.join("\n\n");

  // HTML: tables and inline styles only (Outlook), 600px at most and narrower on a phone, no images and no remote
  // resources. Every value is escaped before it is placed. A printed address (and only the address, not the words around
  // it) may break anywhere, so a long one cannot stretch the table.
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const table = (attrs: string, rows: string) => '<table role="presentation" cellpadding="0" cellspacing="0" border="0"' + attrs + ">" + rows + "</table>";
  // Outlook's Word engine does not pass the font into a nested table, so every cell states it. A long name wraps.
  const text14 = font + "font-size:15px;line-height:1.5;color:" + C.ink + ";word-break:break-word;overflow-wrap:anywhere;";
  const td = (attrs: string, style: string, inner: string) => "<td" + attrs + ' style="' + text14 + style + '">' + inner + "</td>";
  const inline = (value: string) => escapeHtml(value).replace(/\r\n?|\n/g, "<br>");
  const para = (value: string, style = "") => '<p style="margin:0 0 16px;' + style + '">' + inline(value) + "</p>";
  const small = "font-size:13px;color:" + C.muted + ";";
  const address = (url: string) => '<span style="word-break:break-all;overflow-wrap:anywhere;">' + escapeHtml(url) + "</span>";
  const box = (background: string, inner: string) =>
    table(' width="100%" style="margin:0 0 16px;"', "<tr>" + td(' bgcolor="' + background + '"', "border-radius:8px;padding:14px 16px;", inner) + "</tr>");

  const completion = parts.completion;
  const tag = parts.tag
    ? table(' style="margin:0 0 12px;"', "<tr>" + td(' bgcolor="' + TONES[parts.tag.tone][1] + '"', "border-radius:10px;padding:3px 10px;font-size:12px;font-weight:bold;color:" + TONES[parts.tag.tone][0] + ";", escapeHtml(parts.tag.text)) + "</tr>")
    : "";
  const greeting = parts.greetingName ? "Hello " + parts.greetingName + ", " : "";
  // Only the mail's own words are capitalised: a name or a title stays as written.
  const lead = (parts.lead ?? parts.intro.slice(greeting.length)).replace(/^(you are asked|your link to sign|it is now|this is a reminder)\b/, (word) => word[0]!.toUpperCase() + word.slice(1));
  const documentBox = parts.document
    ? box(
        C.soft,
        '<div style="' + small + '">Document</div><div style="font-weight:bold;">' + inline(parts.document) + "</div>" +
          (parts.deadline ? '<div style="margin-top:6px;font-size:13px;color:' + C.amber + ';">' + inline(parts.deadline) + "</div>" : ""),
      )
    : "";
  const quote = parts.message
    ? table(' width="100%" style="margin:0 0 16px;"', "<tr>" + td("", "border-left:3px solid " + C.hair + ";padding:2px 0 2px 14px;color:" + C.muted + ";", inline(parts.message)) + "</tr>")
    : "";
  const fileRows = files
    ? para(files.lead, "margin-bottom:4px;") +
      table(
        ' width="100%" style="margin:0 0 16px;"',
        files.names.map((name) => "<tr>" + td("", "border-bottom:1px solid " + C.hair + ";padding:8px 0;", escapeHtml(name)) + "</tr>").join(""),
      )
    : "";
  const warning = callout.length > 0 ? box(C.redBg, '<div style="color:' + C.red + ';">' + callout.map(inline).join("<br>") + "</div>") : "";
  const code = parts.code
    ? box(C.soft, '<div style="font-size:30px;font-weight:bold;letter-spacing:6px;text-align:center;">' + escapeHtml(parts.code) + "</div>")
    : "";
  const buttonBlock = (link: { label: string; url: string }, fill: string, after = 16) =>
    table(
      ' style="margin:8px 0 20px;"',
      "<tr>" +
        td(
          ' bgcolor="' + fill + '"',
          // The grey edge keeps the button visible where a mail client darkens the card around it.
          "border:1px solid " + C.faint + ";border-radius:8px;padding:13px 28px;",
          '<a href="' + escapeHtml(link.url) + '" style="' + font + "font-size:15px;font-weight:bold;text-decoration:none;color:" + C.white + ';">' +
            escapeHtml(link.label) + "</a>",
        ) +
        "</tr>",
    ) + '<p style="margin:0 0 ' + after + "px;" + small + '">If the button does not work, copy this address:<br>' + address(link.url) + "</p>";
  // name, when the words alone do not say which file: a screen reader reads it instead of "Download".
  const link = (label: string, url: string, color: string, name?: string) =>
    '<a href="' + escapeHtml(url) + '"' + (name ? ' title="' + escapeHtml(name) + '" aria-label="' + escapeHtml(name) + '"' : "") + ' style="' + font + "font-size:15px;font-weight:bold;text-decoration:underline;color:" + color + ';">' + escapeHtml(label) + "</a>";
  // The completion mail's documents: one bordered list, a hair line between rows. A download has its link beside the name and
  // its address printed under it.
  const documentList = (rows: { name: string; url?: string }[]) =>
    table(
      ' width="100%" style="margin:0 0 16px;border:1px solid ' + C.hair + ';border-radius:8px;"',
      rows
        .map((row, index) => {
          const line = index > 0 ? "border-top:1px solid " + C.hair + ";" : "";
          if (!row.url) return "<tr>" + td("", line + "padding:10px 12px;", escapeHtml(row.name)) + "</tr>";
          const action = link("Download", row.url, C.oaktree, "Download " + row.name);
          return (
            "<tr>" + td("", line + "padding:10px 12px 2px;", escapeHtml(row.name)) +
            td(' align="right"', line + "padding:10px 12px 2px;text-align:right;white-space:nowrap;", action) + "</tr>" +
            "<tr>" + td(' colspan="2"', "padding:0 12px 10px;" + small, address(row.url)) + "</tr>"
          );
        })
        .join(""),
    );
  const downloads = completion?.downloads ?? [];
  const documents = !completion
    ? ""
    : files
      ? para(files.lead, "margin-bottom:8px;") + documentList(files.names.map((name) => ({ name })))
      : downloads.length > 1
        ? documentList(downloads.map((file) => ({ name: file.label, url: file.url })))
        : downloads.length === 1 && parts.button
          ? buttonBlock(parts.button, C.oaktree)
          : "";
  // The certificate ID, with the check as the button when there is nothing to download and as a link otherwise.
  const check = completion?.checkUrl ? { label: "Check the certificate", url: completion.checkUrl } : null;
  const panel = completion
    ? box(
        C.soft,
        '<div style="' + small + '">Certificate ID</div><div style="font-size:18px;font-weight:bold;">' + escapeHtml(completion.certificateId) + "</div>" +
          (!check ? "" : downloads.length === 0 ? buttonBlock(check, C.oaktree, 0) : '<div style="margin-top:8px;">' + link(check.label, check.url, C.ink) + '<div style="' + small + '">' + address(check.url) + "</div></div>"),
      )
    : "";
  // With no document box this is how long the download links work, not a signing deadline.
  const notes = [parts.deadline && !documentBox ? para(parts.deadline, small) : "", parts.personalLink ? para(forward, small) : ""];
  const actions = completion
    ? [documents, ...notes, panel]
    : [
        parts.button ? buttonBlock(parts.button, C.ink) : "",
        ...extraLinks.map(
          (item) => '<p style="margin:0 0 16px;">' + escapeHtml(item.label) + ': <a href="' + escapeHtml(item.url) + '" style="color:' + C.ink + ';">' + address(item.url) + "</a></p>",
        ),
        ...notes,
      ];
  const body = [
    tag,
    '<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;">' + escapeHtml(parts.heading) + "</h1>",
    parts.greetingName ? '<p style="margin:0 0 16px;">Hello <strong>' + escapeHtml(parts.greetingName) + "</strong>,</p>" : "",
    para(lead),
    // The completion mail shows the certificate ID in its panel instead of as a sentence.
    ...parts.paragraphs.filter((value) => value !== completion?.idParagraph).map((value) => para(value)),
    documentBox,
    quote,
    completion ? "" : fileRows,
    warning,
    code,
    ...actions,
    table(
      ' width="100%" style="margin-top:8px;"',
      "<tr>" + td("", "border-top:1px solid " + C.hair + ";padding-top:16px;", "Best regards,<br><strong>" + escapeHtml(team) + "</strong>") + "</tr>",
    ),
  ].join("");
  const footer = firmName ? "© " + formatDate(new Date()).slice(-4) + " " + firmName + " · E-signing" : "E-signing";
  const sides = "border-left:1px solid " + C.hair + ";border-right:1px solid " + C.hair + ";";
  const card = table(
    ' width="600" align="center" style="width:100%;max-width:600px;margin:0 auto;text-align:left;"',
    "<tr>" +
      (completion
        ? td(' bgcolor="' + C.oaktree + '"', "padding:16px 24px;font-weight:bold;color:" + C.white + ";", escapeHtml(firmName ?? "E-signing"))
        : td(' bgcolor="' + C.ink + '"', "height:4px;font-size:0;line-height:4px;", "&nbsp;")) +
      "</tr>" +
      "<tr>" + td(' bgcolor="' + C.white + '"', sides + "padding:28px 24px;", body) + "</tr>" +
      "<tr>" + td(' bgcolor="' + C.soft + '" align="center"', "border:1px solid " + C.hair + ";padding:16px 24px;text-align:center;" + small, inline(footer) + "<br>" + inline(help)) + "</tr>",
  );
  // The card is centred on a soft page. Outlook ignores max-width, so it gets a fixed 600px wrapper of its own.
  const html = table(
    ' width="100%" style="width:100%;"',
    "<tr>" +
      td(
        ' align="center" bgcolor="' + C.soft + '"',
        "padding:24px 8px;",
        '<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->' +
          card +
          "<!--[if mso]></td></tr></table><![endif]-->",
      ) +
      "</tr>",
  );
  return { text, html };
}
