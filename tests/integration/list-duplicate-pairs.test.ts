import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { canonicalText } from "@/server/contacts/canonical-text";
import { findDuplicateContacts } from "@/server/contacts/find-duplicate-contacts";
import { listDuplicatePairs } from "@/server/contacts/list-duplicate-pairs";
import { recordDuplicateDecision } from "@/server/contacts/record-duplicate-decision";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const ALL = [["contacts", "READ"], ["contacts", "UPDATE"]] as [string, "READ" | "UPDATE"][];

async function setup(label: string, grants: [string, "READ" | "UPDATE" | "CREATE"][] = ALL) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { workspaceId: ws.id, ctx: personCtx(user.id, ws.id, role.id), roleId: role.id, userId: user.id };
}

type Extra = { idNumberHash?: string; emails?: string[]; phones?: string[]; deleted?: boolean };

async function person(workspaceId: string, fullName: string, extra: Extra = {}) {
  const contact = await db.contact.create({
    data: {
      workspaceId,
      fullName,
      canonicalName: canonicalText(fullName),
      contactType: "INDIVIDUAL",
      idNumberHash: extra.idNumberHash ?? null,
      deletedAt: extra.deleted ? new Date() : null,
    },
  });
  for (const value of extra.emails ?? []) {
    await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value } });
  }
  for (const value of extra.phones ?? []) {
    await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "PHONE", value } });
  }
  return contact;
}

describe("listDuplicatePairs", () => {
  it("lists pairs that share an ID-number hash, and agrees with findDuplicateContacts", async () => {
    const { workspaceId, ctx } = await setup("dup-hash");
    const a = await person(workspaceId, "Lim Wei Jie", { idNumberHash: "hash-lim" });
    const b = await person(workspaceId, "Lim Wei-Jie", { idNumberHash: "hash-lim" });
    await person(workspaceId, "Priya Raman", { idNumberHash: "hash-priya" });

    const pairs = await listDuplicatePairs(ctx);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({ leftContactId: a.id, rightContactId: b.id, reasons: ["SAME_ID_NUMBER"] });

    const fromA = await findDuplicateContacts(ctx, { contactId: a.id });
    expect(fromA).toEqual([expect.objectContaining({ contactId: b.id, reasons: ["SAME_ID_NUMBER"] })]);
    const fromB = await findDuplicateContacts(ctx, { contactId: b.id });
    expect(fromB.map((c) => c.contactId)).toEqual([a.id]);
  });

  it("pairs same-name contacts only with a shared email, ignoring case", async () => {
    const { workspaceId, ctx } = await setup("dup-name");
    const a = await person(workspaceId, "Lim Wei Jie", { emails: ["Weijie.Lim@Harbourline.example"] });
    const b = await person(workspaceId, "Lim Wei Jie", { emails: ["weijie.lim@harbourline.example"] });
    await person(workspaceId, "Lim Wei Jie", { phones: ["+65 9123 4567"] });

    const pairs = await listDuplicatePairs(ctx);
    expect(pairs.map((p) => [p.leftContactId, p.rightContactId, p.reasons])).toEqual([
      [a.id, b.id, ["SAME_NAME_AND_CONTACT"]],
    ]);
    const fromA = await findDuplicateContacts(ctx, { contactId: a.id });
    expect(fromA.map((c) => c.contactId)).toEqual([b.id]);
  });

  it("hides a pair ruled out while both records are unchanged, and shows it again after a change", async () => {
    const { workspaceId, ctx } = await setup("dup-decided");
    const a = await person(workspaceId, "Lim Wei Jie", { emails: ["Lim@Harbourline.example", "lim@harbourline.example"] });
    const b = await person(workspaceId, "Lim Wei Jie", { emails: ["lim@harbourline.example"] });

    expect(await listDuplicatePairs(ctx)).toHaveLength(1);
    await recordDuplicateDecision(ctx, {
      leftContactId: a.id,
      rightContactId: b.id,
      decision: "NOT_DUPLICATE",
      reason: "Different people with the same name",
    });
    expect(await listDuplicatePairs(ctx)).toHaveLength(0);
    expect(await findDuplicateContacts(ctx, { contactId: a.id })).toHaveLength(0);

    await db.contactDetail.create({
      data: { workspaceId, contactId: a.id, detailType: "PHONE", value: "+65 9123 4567" },
    });
    const after = await listDuplicatePairs(ctx);
    expect(after.map((p) => [p.leftContactId, p.rightContactId])).toEqual([[a.id, b.id]]);
    expect(await findDuplicateContacts(ctx, { contactId: a.id })).toHaveLength(1);
  });

  it("leaves out deleted contacts and other workspaces", async () => {
    const { workspaceId, ctx } = await setup("dup-scope");
    await person(workspaceId, "Lim Wei Jie", { idNumberHash: "hash-x" });
    await person(workspaceId, "Lim Wei Jie", { idNumberHash: "hash-x", deleted: true });
    const other = await setup("dup-scope-other");
    await person(other.workspaceId, "Lim Wei Jie", { idNumberHash: "hash-x" });
    await person(other.workspaceId, "Lim Wei Jie", { idNumberHash: "hash-x" });

    expect(await listDuplicatePairs(ctx)).toHaveLength(0);
    expect(await listDuplicatePairs(other.ctx)).toHaveLength(1);
  });

  it("refuses a role without contacts read", async () => {
    const { workspaceId } = await setup("dup-deny");
    const role = await makeRole(workspaceId, []);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, workspaceId, role.id);
    await expect(listDuplicatePairs(personCtx(user.id, workspaceId, role.id))).rejects.toBeInstanceOf(PermissionError);
  });

  it("puts the record that stays on the left: more company links, then the older record", async () => {
    const { workspaceId, ctx } = await setup("dup-master");
    const first = await person(workspaceId, "Mei Ling Tan", { idNumberHash: "hash-m" });
    const second = await person(workspaceId, "M. L. Tan", { idNumberHash: "hash-m" });
    const [older, newer] = first.createdAt <= second.createdAt ? [first, second] : [second, first];
    const tied = await listDuplicatePairs(ctx);
    expect(tied[0].leftContactId).toBe(older.id);
    expect(tied[0].leftStaysBecause).toBe(first.createdAt.getTime() === second.createdAt.getTime() ? "ID_ORDER" : "OLDER");

    const company = await db.company.create({ data: { workspaceId, uen: "201912345K", name: "Kopi Lane Holdings Pte Ltd" } });
    await db.companyContact.create({ data: { workspaceId, companyId: company.id, contactId: newer.id, relationship: "Director" } });
    const linked = await listDuplicatePairs(ctx);
    expect(linked[0].leftContactId).toBe(newer.id);
    expect(linked[0].leftStaysBecause).toBe("MORE_LINKS");
    expect([linked[0].leftLinkCount, linked[0].rightLinkCount]).toEqual([1, 0]);
  });
});
