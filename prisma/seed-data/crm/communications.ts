import { companyUenByKey } from "./companies-data";
import type { SeedDb } from "./types";

type MailSeed = {
  key: string;
  direction: "INBOUND" | "OUTBOUND";
  subject: string;
  to: string[];
  sentAt: string;
  body: string;
};

// Made-up mail threads matched to companies. Natural key: externalMessageId.
const MAILS: MailSeed[] = [
  { key: "hl", direction: "INBOUND", subject: "Re: Services agreement signature", to: ["clients@oaktree.example"], sentAt: "2026-11-25T10:12:00+08:00", body: "Thanks for the reminder. I have read the services agreement and will sign once the fee schedule is confirmed." },
  { key: "lo", direction: "INBOUND", subject: "Final accounts attached", to: ["clients@oaktree.example"], sentAt: "2026-11-23T09:00:00+08:00", body: "Attached are the FY2026 final accounts for your review." },
  { key: "kl", direction: "INBOUND", subject: "Bank statements for October", to: ["clients@oaktree.example"], sentAt: "2026-11-20T09:30:00+08:00", body: "Please find the October bank statements attached." },
  { key: "kl", direction: "OUTBOUND", subject: "Reminder: services agreement", to: ["ahmad@kopilane.example", "joyce@kopilane.example"], sentAt: "2026-11-19T10:00:00+08:00", body: "A friendly reminder that the services agreement is still waiting for both directors to sign." },
  { key: "ss", direction: "INBOUND", subject: "New office address", to: ["clients@oaktree.example"], sentAt: "2026-11-24T14:00:00+08:00", body: "We are moving to a new office and would like the registered address updated once it is confirmed." },
];

export async function seedCommunications(db: SeedDb, workspaceId: string): Promise<void> {
  for (const [index, mail] of MAILS.entries()) {
    const company = await db.company.findUnique({
      where: { workspaceId_uen: { workspaceId, uen: companyUenByKey(mail.key) } },
      select: { id: true },
    });
    if (!company) throw new Error("Seed bug: company " + mail.key + " not seeded");
    const fields = {
      companyId: company.id,
      channel: "EMAIL_CHANNEL" as const,
      direction: mail.direction,
      subject: mail.subject,
      body: mail.body,
      toEmails: mail.to,
      sentAt: new Date(mail.sentAt),
    };
    const externalMessageId = "seed-mail-" + index;
    const existing = await db.communication.findFirst({
      where: { workspaceId, externalMessageId },
      select: { id: true },
    });
    if (existing) {
      await db.communication.update({ where: { id: existing.id }, data: fields });
    } else {
      await db.communication.create({ data: { workspaceId, externalMessageId, ...fields } });
    }
  }
}
