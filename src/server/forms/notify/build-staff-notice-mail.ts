import { escapeHtml } from "@/lib/templates/escape-html";

// The staff notice: the form, the reference, when it came in, who sent it, a link, and what is attached. No answers are in the mail; every
// value is escaped in both the text and the HTML part. The subject uses the form title cut at 150 characters.
export function buildStaffNoticeMail(input: {
  formTitle: string;
  reference: string;
  submittedText: string;
  respondent: string | null;
  link: string | null;
  mode: "attachments" | "link_only";
  /** Uploaded files attached, not counting the PDF. */
  attachedCount: number;
  omitted: number;
  pdfDropped: boolean;
  /** The PDF could not be made at all (the mail is then link-only). */
  pdfFailed?: boolean;
}): { subject: string; text: string; html: string } {
  const title = input.formTitle.slice(0, 150);
  const lines: string[] = [
    "Form: " + input.formTitle,
    "Reference: " + input.reference,
    "Submitted: " + input.submittedText,
    "Respondent: " + (input.respondent && input.respondent !== "" ? input.respondent : "Not given"),
    input.link ? "Open the response: " + input.link : "Open it in Oakportal to read the answers and files.",
  ];
  if (input.mode === "attachments" && !input.pdfDropped) {
    if (input.attachedCount > 0) {
      lines.push("The answers (PDF) and " + input.attachedCount + (input.attachedCount === 1 ? " file are attached." : " files are attached."));
    } else {
      lines.push("The answers (PDF) are attached.");
    }
  } else {
    lines.push("Open the response to read the answers and files.");
  }
  if (input.omitted > 0) {
    lines.push(input.omitted + (input.omitted === 1 ? " file was not attached because of size limits." : " files were not attached because of size limits."));
  }
  if (input.pdfDropped) lines.push("The PDF was too big to attach.");
  if (input.pdfFailed) lines.push("The PDF could not be made, so it is not attached.");
  const text = lines.join("\n");
  const html = lines
    .map((line) => {
      const label = line.indexOf(": ");
      if (input.link && line.startsWith("Open the response: ")) {
        return `<p><a href="${escapeHtml(input.link)}">Open the response</a></p>`;
      }
      return label > 0 && /^(Form|Reference|Submitted|Respondent): /.test(line)
        ? `<p><strong>${escapeHtml(line.slice(0, label))}:</strong> ${escapeHtml(line.slice(label + 2))}</p>`
        : `<p>${escapeHtml(line)}</p>`;
    })
    .join("");
  return { subject: "New response: " + title, text, html };
}
