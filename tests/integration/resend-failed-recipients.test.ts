import "./load-test-env";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { resendFailedRecipients } from "@/server/requests/resend-failed-recipients";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { loadRequestSummaries } from "@/server/requests/load-request-summaries";
import { makeVaultUser } from "./helpers/make-vault-user";

const mail = vi.hoisted(() => ({ sent: [] as string[], failing: new Set<string>() }));
vi.mock("@/lib/mail/send-mail", () => ({
  sendMail: async (_ctx: unknown, input: { to: string[] }) => {
    if (mail.failing.has(input.to[0]!)) throw new Error("rejected");
    mail.sent.push(input.to[0]!);
  },
}));

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
});

async function person(workspaceId: string, companyId: string, name: string, email: string) {
  const contact = await db.contact.create({ data: { workspaceId, fullName: name, firstName: name } });
  await db.companyContact.create({ data: { workspaceId, companyId, contactId: contact.id, relationship: "Director" } });
  await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
  return contact.id;
}

describe("a partly sent request", () => {
  it("shows who was not emailed and sends again only to them", async () => {
    const staff = await makeVaultUser("req-resend", [["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"]]);
    const a = await person(staff.workspaceId, staff.company.id, "Mei Ling Tan", "mei.ling@kopilane.example");
    const b = await person(staff.workspaceId, staff.company.id, "Daniel Koh", "daniel@harbourline.example");
    const c = await person(staff.workspaceId, staff.company.id, "Aisha Rahman", "aisha@kopilane.example");
    const created = await createDocumentRequest(staff.ctx, {
      companyId: staff.company.id, message: "Please send these.", dueDate: null, reminderIntervalDays: 3,
      recipientContactIds: [a, b, c], items: ["Bank statement"],
    });
    mail.failing.add("daniel@harbourline.example");
    await expect(sendDocumentRequest(staff.ctx, created.id)).rejects.toThrow(/not every recipient/);
    const [summary] = await loadRequestSummaries(staff.ctx, { requestId: created.id });
    expect(summary?.unsentRecipientNames).toEqual(["Daniel Koh"]);

    mail.sent.length = 0;
    mail.failing.clear();
    const again = await resendFailedRecipients(staff.ctx, created.id);
    expect(again.sent).toBe(1);
    expect(mail.sent).toEqual(["daniel@harbourline.example"]);
    const [after] = await loadRequestSummaries(staff.ctx, { requestId: created.id });
    expect(after?.unsentRecipientNames).toEqual([]);
    await expect(resendFailedRecipients(staff.ctx, created.id)).rejects.toThrow(/already been emailed/);
  });
});
