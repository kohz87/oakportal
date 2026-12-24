import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { asRecord } from "../as-record";
import { fallbackIntakeTitle } from "../fallback-intake-title";
import { keyWords } from "./key-words";
import { plainDays } from "./plain-days";
import { proposalOp } from "./proposal-op";

const LOGGED: Record<string, string> = {
  EMAIL_CHANNEL: "an email",
  PORTAL_MESSAGE_CHANNEL: "a portal message",
  SMS_CHANNEL: "an SMS",
  CALL: "a call",
  MEETING: "a meeting",
  NOTE: "a note",
};

// The titles of these hold a day the server wrote as 2026-12-31. In any other title a day can be the agent's own text, which stays.
const SERVER_DAYS = new Set(["deferOccurrence", "enterQuantity", "reopenOccurrence", "waiveOccurrence", "markDeadlineFiled"]);

// What an intake item is, in plain words: its stored title, or for an agent's proposal that has none, what it would do ("New task:
// Hold the FY2025 AGM"). ID numbers are masked.
export function proposalHeading(row: { title: string | null; resource: string; changes: unknown }): string {
  const op = proposalOp(row.resource, row.changes);
  if (row.title) return maskIdText(op && SERVER_DAYS.has(op) ? plainDays(row.title) : row.title);
  const record = asRecord(row.changes) ?? {};
  const about = (value: unknown) => (typeof value === "string" && value.trim() !== "" ? ": " + value : "");
  if (op === "createTask") return maskIdText("New task" + about(record.title));
  if (op === "logCommunication") return maskIdText("Log " + (LOGGED[String(record.channel)] ?? "a communication") + about(record.subject));
  return maskIdText(op ? keyWords(op) : fallbackIntakeTitle(row.resource));
}
