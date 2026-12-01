import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { canonicalText } from "@/server/contacts/canonical-text";
import { findDuplicateContacts } from "@/server/contacts/find-duplicate-contacts";
import { findSimilarContacts } from "@/server/contacts/find-similar-contacts";
import { listDuplicatePairs } from "@/server/contacts/list-duplicate-pairs";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [["contacts", "READ"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { workspaceId: ws.id, ctx: personCtx(user.id, ws.id, role.id) };
}

async function contact(workspaceId: string, fullName: string, contactType: "INDIVIDUAL" | "CORPORATE", email?: string) {
  const row = await db.contact.create({ data: { workspaceId, fullName, canonicalName: canonicalText(fullName), contactType } });
  if (email) await db.contactDetail.create({ data: { workspaceId, contactId: row.id, detailType: "EMAIL", value: email } });
  return row;
}

describe("loose contact name matching", () => {
  it("lists two companies that differ only by an ending and an (ACRA) tag, from both sides", async () => {
    const { workspaceId, ctx } = await setup("sim-corp");
    const a = await contact(workspaceId, "Kopi Lane Pte. Ltd.", "CORPORATE");
    const b = await contact(workspaceId, "KOPI LANE PTE LTD (ACRA)", "CORPORATE");
    await contact(workspaceId, "Kopi Lanes Pte Ltd", "CORPORATE");
    const pairs = await listDuplicatePairs(ctx);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]?.reasons).toEqual(["SIMILAR_NAME"]);
    expect([pairs[0]?.leftContactId, pairs[0]?.rightContactId].sort()).toEqual([a.id, b.id].sort());
    const fromA = await findDuplicateContacts(ctx, { contactId: a.id });
    expect(fromA).toEqual([expect.objectContaining({ contactId: b.id, reasons: ["SIMILAR_NAME"] })]);
  });

  it("lists two people with a loosely matching name only when they share an email", async () => {
    const { workspaceId, ctx } = await setup("sim-person");
    await contact(workspaceId, "Tan Wei Ming", "INDIVIDUAL", "wm@harbourline.example");
    await contact(workspaceId, "tan  wei-ming", "INDIVIDUAL", "WM@harbourline.example");
    await contact(workspaceId, "Tan WeiMing", "INDIVIDUAL");
    const pairs = await listDuplicatePairs(ctx);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]?.reasons).toEqual(["SAME_NAME_AND_CONTACT"]);
  });
});

describe("identical company names", () => {
  it("are listed as a possible duplicate, whatever case or punctuation, with canonical names built from the names", async () => {
    const { workspaceId, ctx } = await setup("sim-identical");
    await contact(workspaceId, "Harbourline Logistics Pte. Ltd.", "CORPORATE");
    await contact(workspaceId, "Harbourline Logistics Pte. Ltd.", "CORPORATE");
    await contact(workspaceId, "HARBOURLINE LOGISTICS PTE LTD", "CORPORATE");
    await contact(workspaceId, "Someone Else Pte. Ltd.", "CORPORATE");
    const pairs = await listDuplicatePairs(ctx);
    expect(pairs).toHaveLength(3);
    expect(pairs.every((pair) => pair.reasons.join() === "SIMILAR_NAME")).toBe(true);
  });
});

describe("findSimilarContacts", () => {
  it("finds nothing, and does not fail, for someone without contacts:read", async () => {
    const { workspaceId } = await setup("sim-no-read");
    const ws = await makeWorkspace("sim-no-read-role");
    const role = await makeRole(ws.id, [["contacts", "CREATE"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    await contact(ws.id, "Kopi Lane Pte Ltd", "CORPORATE");
    expect(await findSimilarContacts(personCtx(user.id, ws.id, role.id), { fullName: "Kopi Lane Pte Ltd" })).toEqual([]);
    expect(workspaceId).toBeTruthy();
  });

  it("finds a company by name ignoring case, endings and tags, and says why", async () => {
    const { workspaceId, ctx } = await setup("sim-find-name");
    const existing = await contact(workspaceId, "Kopi Lane Pte Ltd", "CORPORATE");
    const found = await findSimilarContacts(ctx, { fullName: "kopi lane PTE. LTD. (ACRA)" });
    expect(found).toEqual([{ contactId: existing.id, fullName: "Kopi Lane Pte Ltd", contactType: "CORPORATE", why: "SIMILAR_NAME" }]);
  });

  it("finds a contact by the same email or phone under another name", async () => {
    const { workspaceId, ctx } = await setup("sim-find-detail");
    const byEmail = await contact(workspaceId, "Priya Raman", "INDIVIDUAL", "priya@harbourline.example");
    const byPhone = await contact(workspaceId, "Lim Wei Jie", "INDIVIDUAL");
    await db.contactDetail.create({ data: { workspaceId, contactId: byPhone.id, detailType: "PHONE", value: "+65 9123 4567" } });
    const found = await findSimilarContacts(ctx, { fullName: "Someone Else", email: "Priya@Harbourline.example", phone: "9123-4567" });
    expect(found.map((hit) => [hit.contactId, hit.why]).sort()).toEqual(
      [[byEmail.id, "SAME_EMAIL"], [byPhone.id, "SAME_PHONE"]].sort(),
    );
  });

  it("finds nothing for a new name, ignores deleted contacts and other workspaces", async () => {
    const { workspaceId, ctx } = await setup("sim-find-none");
    const other = await setup("sim-find-other");
    const gone = await contact(workspaceId, "Gone Person", "INDIVIDUAL");
    await db.contact.update({ where: { id: gone.id }, data: { deletedAt: new Date() } });
    await contact(other.workspaceId, "Fresh Name", "INDIVIDUAL");
    expect(await findSimilarContacts(ctx, { fullName: "Gone Person" })).toEqual([]);
    expect(await findSimilarContacts(ctx, { fullName: "Fresh Name" })).toEqual([]);
  });
});
