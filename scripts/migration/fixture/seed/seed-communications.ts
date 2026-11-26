import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/** Two client requests and four emails on Kopi Lane and Harbourline (all made up). */
export async function seedCommunications(client: Client): Promise<void> {
  await insertRows(client, "client_requests", [
    { id: fxid("req", 1), tenant_id: TENANT_ID, company_id: fxid("co", 1), title: "FY2026 bank statements", description: "Please upload the December statements for the operating account.", due_date: "2026-12-05", status: "REQUEST_PENDING", priority: "PRIORITY_HIGH", created_by_id: fxid("user", 1), created_at: NOW, resolved_by_id: null, resolved_at: null },
    { id: fxid("req", 2), tenant_id: TENANT_ID, company_id: fxid("co", 2), title: "Updated register of charges", description: "Confirm whether the lease charge has been discharged.", due_date: "2026-12-10", status: "REQUEST_IN_PROGRESS", priority: "PRIORITY_NORMAL", created_by_id: fxid("user", 2), created_at: NOW, resolved_by_id: null, resolved_at: null },
  ]);

  const mail = (n: number, companyN: number, direction: string, subject: string, body: string, to: string[], fromUser: number | null, sentAt: string, requestN: number | null): Record<string, unknown> => ({
    id: fxid("com", n), tenant_id: TENANT_ID, company_id: fxid("co", companyN), client_request_id: requestN === null ? null : fxid("req", requestN),
    direction, channel: "EMAIL_CHANNEL", subject, body, from_user_id: fromUser === null ? null : fxid("user", fromUser),
    from_client_user_id: null, to_emails: to, external_message_id: `fx-msg-${n}`, thread_id: `fx-thread-${companyN}`,
    sent_at: sentAt, read_at: direction === "INBOUND" ? null : sentAt, created_at: sentAt,
  });
  await insertRows(client, "communications", [
    mail(1, 1, "OUTBOUND", "FY2026 bank statements", "Hi Mei Ling, please upload the December statements when you can. (Made-up sample.)", ["mei.ling.tan@fixture.example"], 1, "2026-11-19 10:00:00", 1),
    mail(2, 1, "INBOUND", "Re: FY2026 bank statements", "Thanks, I will upload them by Friday. (Made-up sample.)", ["office@fixture.example"], null, "2026-11-19 15:42:00", 1),
    mail(3, 2, "OUTBOUND", "Updated register of charges", "Hello Siti, could you confirm the lease charge status? (Made-up sample.)", ["siti.yusof@fixture.example"], 2, "2026-11-20 09:30:00", 2),
    mail(4, 2, "INBOUND", "Re: Updated register of charges", "The bank has not yet issued the discharge letter. (Made-up sample.)", ["office@fixture.example"], null, "2026-11-20 11:05:00", null),
  ]);
}
