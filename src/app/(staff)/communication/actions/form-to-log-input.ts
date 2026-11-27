import type { LogCommunicationInput } from "@/server/communication/log-communication";
import { withSingaporeOffset } from "../_lib/with-singapore-offset";

// Reads the log form. Empty optional fields become undefined; the service schema checks the rest.
export function formToLogInput(formData: FormData): LogCommunicationInput {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  const subject = text("subject");
  const fromEmail = text("fromEmail");
  return {
    companyId: text("companyId"),
    channel: text("channel"),
    direction: text("direction"),
    subject: subject === "" ? undefined : subject,
    body: text("body"),
    fromEmail: fromEmail === "" ? undefined : fromEmail,
    toEmails: [],
    sentAt: withSingaporeOffset(text("sentAt")),
  } as LogCommunicationInput;
}
