import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { MAILBOX } from "./mailbox-address";

// A workspace's Microsoft 365 connector with Read email on, and made-up clients: ZZ Test Pte. Ltd. (company address and a contact),
// ZZ Second Pte. Ltd. (the same contact as a second link) and ZZ Holder Pte. Ltd., which wrongly has the shared mailbox's own address on file
// (in mixed case), so a test fails if the mailbox address ever matches.
export async function makeMailboxFixture(workspaceId: string) {
  const config = { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "secret-made-up-xyz", mailbox: MAILBOX, syncMail: true, lookbackDays: 30 };
  const connector = await db.connector.create({
    data: { workspaceId, type: "SHAREPOINT", name: "Microsoft 365", provider: "microsoft-365", isDefault: true, configEncrypted: encryptText(JSON.stringify(config)) },
  });
  const [a, b, holder] = await Promise.all([
    db.company.create({ data: { workspaceId, uen: "201900001A", name: "ZZ Test Pte. Ltd." } }),
    db.company.create({ data: { workspaceId, uen: "201900002B", name: "ZZ Second Pte. Ltd." } }),
    db.company.create({ data: { workspaceId, uen: "201900003C", name: "ZZ Holder Pte. Ltd." } }),
  ]);
  const contact = await db.contact.create({ data: { workspaceId, fullName: "Alice Tan" } });
  const gone = await db.contact.create({ data: { workspaceId, fullName: "Gone Person", deletedAt: new Date() } });
  await db.contactDetail.createMany({
    data: [
      { workspaceId, companyId: a.id, detailType: "EMAIL", value: "Info@ZZ-Test.example" },
      { workspaceId, contactId: contact.id, detailType: "EMAIL", value: "alice@client.example" },
      { workspaceId, contactId: gone.id, detailType: "EMAIL", value: "gone@client.example" },
      { workspaceId, companyId: holder.id, detailType: "EMAIL", value: "Office@Firm.Example" },
    ],
  });
  await db.companyContact.createMany({
    data: [
      { workspaceId, companyId: a.id, contactId: contact.id, relationship: "Director" },
      { workspaceId, companyId: b.id, contactId: contact.id, relationship: "Shareholder" },
      { workspaceId, companyId: a.id, contactId: gone.id, relationship: "Director" },
    ],
  });
  return { connector, a, b, holder };
}
