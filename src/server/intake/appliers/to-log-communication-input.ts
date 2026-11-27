import { AppError } from "@/lib/errors";
import type { LogCommunicationInput } from "@/server/communication/log-communication";

// Agent communication proposals keep their payload in changes. A null subject is left out for the service.
export function toLogCommunicationInput(changes: unknown): LogCommunicationInput {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new AppError("This communication proposal has no details to log.", "CHANGES_INVALID", 422);
  }
  const record = changes as Record<string, unknown>;
  const subject = typeof record.subject === "string" && record.subject.trim() !== "" ? record.subject : undefined;
  const sentAt = typeof record.sentAt === "string" ? new Date(record.sentAt) : undefined;
  const fromEmail = typeof record.fromEmail === "string" && record.fromEmail.trim() !== "" ? record.fromEmail : undefined;
  return {
    companyId: record.companyId as string,
    channel: record.channel as LogCommunicationInput["channel"],
    direction: record.direction as LogCommunicationInput["direction"],
    subject,
    body: record.body as string,
    fromEmail,
    toEmails: Array.isArray(record.toEmails) ? (record.toEmails as string[]) : [],
    sentAt,
  };
}
