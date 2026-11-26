import { formatDate } from "@/lib/time/format-date";

export interface RequestMailInput {
  companyName: string;
  recipientName: string;
  message: string | null;
  items: readonly string[];
  link: string;
  dueDate: Date | null;
  reminder: boolean;
}

export interface RequestMail {
  subject: string;
  text: string;
}

const DEFAULT_MESSAGE = "Please upload the documents listed below. You can take a photo or upload a PDF.";

// The email to one recipient. Plain text only; it names the company and the items, never a staff member.
export function buildRequestMail(input: RequestMailInput): RequestMail {
  const body = input.reminder
    ? "This is a reminder. We are still waiting for the documents below."
    : (input.message ?? DEFAULT_MESSAGE);
  const lines = [
    "Hello " + input.recipientName + ",",
    "",
    body,
    "",
    "Documents needed:",
    ...input.items.map((item) => "- " + item),
    "",
    "Upload them here: " + input.link,
  ];
  if (input.dueDate) lines.push("", "Please send them by " + formatDate(input.dueDate) + ".");
  lines.push("", "This link is for you only. Please do not forward it.");
  const prefix = input.reminder ? "Reminder: " : "";
  return { subject: prefix + "Documents needed for " + input.companyName, text: lines.join("\n") };
}
