import { escapeHtml } from "@/lib/templates/escape-html";

export interface ResponsePdfInput {
  formTitle: string;
  respondentName: string;
  submittedAt: string;
  companyName: string | null;
  answers: { label: string; value: string }[];
  attachments: string[];
}

const STYLE =
  "body{font:13px/1.55 Arial,Helvetica,sans-serif;color:#1a1a1a}h1{font-size:20px;margin:0 0 4px}" +
  "p.sub{margin:0 0 18px;color:#555}table{width:100%;border-collapse:collapse}" +
  "th,td{text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid #ddd}" +
  "th{width:34%;font-weight:600;color:#333}h2{font-size:14px;margin:22px 0 6px}ul{margin:0;padding-left:18px}";

// A plain, print-ready page of one response. Every value is escaped; ID numbers arrive already masked.
export function buildResponsePdfHtml(input: ResponsePdfInput): string {
  const rows = input.answers.length
    ? input.answers.map((row) => "<tr><th>" + escapeHtml(row.label) + "</th><td>" + escapeHtml(row.value).replace(/\n/g, "<br>") + "</td></tr>").join("")
    : '<tr><td colspan="2">No answers were given.</td></tr>';
  const files = input.attachments.length
    ? "<h2>Attachments</h2><ul>" + input.attachments.map((name) => "<li>" + escapeHtml(name) + "</li>").join("") + "</ul>"
    : "";
  const sub = [input.formTitle, "Submitted " + input.submittedAt, input.companyName ?? ""].filter(Boolean).map(escapeHtml).join(" · ");
  return (
    '<!doctype html><html><head><meta charset="utf-8"><style>' + STYLE + "</style></head><body><h1>" +
    escapeHtml(input.respondentName) + '</h1><p class="sub">' + sub + "</p><table>" + rows + "</table>" + files + "</body></html>"
  );
}
