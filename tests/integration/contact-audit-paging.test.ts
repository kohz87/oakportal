import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countAuditForContact } from "@/server/audit-history/count-audit-for-contact";
import { listAuditForContact } from "@/server/audit-history/list-audit-for-contact";
import { makeVaultUser } from "./helpers/make-vault-user";

// Seven history rows of one contact, all written in the same instant (only the id can tell them apart), with other people's rows beside them.
async function contactWithHistory() {
  const user = await makeVaultUser("ct-audit-page", [["contacts", "READ"]] as never);
  const at = new Date("2026-12-01T02:00:00Z");
  const row = (resourceId: string, i: number, actorName = "ZZ UX TEST " + (i % 3)) => ({ workspaceId: user.workspaceId, at, actorType: "PERSON" as const, actorName, channel: "PORTAL" as const, action: "CONTACT_UPDATED", resource: "contacts", resourceId, summary: "Changed field " + i });
  await db.auditLog.createMany({ data: [...Array.from({ length: 7 }, (_, i) => row("ZZ-contact", i)), row("ZZ-other-contact", 99)] });
  return user.ctx;
}

describe("contact history paging", () => {
  it("pages the whole history in one order, with no row repeated or missing when rows tie on time", async () => {
    const ctx = await contactWithHistory();
    const pages = await Promise.all([1, 2, 3].map((page) => listAuditForContact(ctx, { contactId: "ZZ-contact", page, limit: 3 })));
    const ids = pages.flat().map((row) => row.id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(await countAuditForContact(ctx, { contactId: "ZZ-contact" })).toBe(7);
  });
  it("sorts the whole history, not one page", async () => {
    const ctx = await contactWithHistory();
    const sort = { key: "actor", dir: "desc" } as const;
    const names = (await Promise.all([1, 2, 3].map((page) => listAuditForContact(ctx, { contactId: "ZZ-contact", page, limit: 3, sort })))).flat().map((row) => row.actorName);
    expect(names).toEqual([...names].sort().reverse());
    expect(names[0]).toBe("ZZ UX TEST 2");
  });
});
