import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getScreeningSummary } from "@/server/companies/get-screening-summary";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { addContactScreening } from "@/server/contacts/screening/add-contact-screening";
import { decideContactScreening } from "@/server/contacts/screening/decide-contact-screening";
import { listContactScreenings } from "@/server/contacts/screening/list-contact-screenings";
import { listScreeningStatuses } from "@/server/contacts/screening/list-screening-statuses";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// Screening results on contacts: who may record them, what counts, and that none is lost in a merge.
describe("screening results of a contact", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let other: Awaited<ReturnType<typeof makeVaultUser>>;
  let admin: ReturnType<typeof personCtx>;
  const GRANTS: Parameters<typeof makeVaultUser>[1] = [["contacts", "READ"], ["contacts", "UPDATE"], ["contacts", "DELETE"], ["companies", "READ"]];
  beforeAll(async () => {
    staff = await makeVaultUser("screening", GRANTS);
    other = await makeVaultUser("screening-other", GRANTS);
    const role = await makeRole(staff.workspaceId, GRANTS);
    await db.role.update({ where: { id: role.id }, data: { name: "Admin", isSystem: true } });
    const user = await makeUser({ name: "ZZ Admin" });
    await makeMembership(user.id, staff.workspaceId, role.id);
    admin = personCtx(user.id, staff.workspaceId, role.id);
  });
  afterAll(async () => {
    for (const one of [staff, other]) await deleteTestWorkspace(db, one.workspaceId);
  });
  const contact = (fullName: string) => db.contact.create({ data: { workspaceId: staff.workspaceId, fullName } });
  const add = (contactId: string, outcome: string, checkedOn = "2026-01-02", ctx = admin) => addContactScreening(ctx, { contactId, outcome, checkedOn, note: "" });
  const status = async (contactId: string) => (await listScreeningStatuses(staff.ctx, [contactId])).get(contactId)?.status;

  it("only an Admin adds and decides, and never for a day to come or a contact of another workspace", async () => {
    const { id } = await contact("ZZ UX TEST One");
    await expect(add(id, "CLEAR", "2026-01-02", staff.ctx)).rejects.toThrow("Only an Admin");
    await expect(add(id, "CLEAR", "2999-01-01")).rejects.toThrow();
    await expect(add(id, "CLEAR", "2026-01-02", { ...admin, actor: "agent" })).rejects.toThrow();
    const far = await db.contact.create({ data: { workspaceId: other.workspaceId, fullName: "ZZ UX TEST Far" } });
    await expect(add(far.id, "CLEAR")).rejects.toThrow("Contact not found.");
    const made = await add(id, "POSSIBLE_MATCH");
    await expect(decideContactScreening(staff.ctx, { screeningId: made.id, decision: "RULED_OUT", note: "ZZ" })).rejects.toThrow("Only an Admin");
    expect(await listContactScreenings(staff.ctx, { contactId: id })).toHaveLength(1);
    expect(await status(id)).toBe("Possible match");
  });

  it("a possible match is decided once, and names its company until then", async () => {
    const { id } = await contact("ZZ UX TEST Two");
    await db.companyOfficer.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, role: "DIRECTOR", name: "ZZ UX TEST Two", contactId: id } });
    const open = await add(id, "POSSIBLE_MATCH");
    await add(id, "CLEAR", "2026-02-02");
    expect(await status(id)).toBe("Possible match");
    expect((await getScreeningSummary(staff.ctx)).possible.map((one) => one.id)).toEqual([staff.company.id]);
    const decide = (decision: string) => decideContactScreening(admin, { screeningId: open.id, decision, note: "Another birth date" });
    const both = await Promise.allSettled([decide("RULED_OUT"), decide("RULED_OUT")]);
    expect(both.map((one) => one.status).sort()).toEqual(["fulfilled", "rejected"]);
    await expect(decide("CONFIRMED")).rejects.toThrow("already decided");
    expect(await status(id)).toBe("Clear");
    expect((await getScreeningSummary(staff.ctx)).possible).toEqual([]);
    expect((await listContactScreenings(staff.ctx, { contactId: id })).at(-1)).toMatchObject({ decision: "RULED_OUT", createdBy: "ZZ Admin", decidedBy: "ZZ Admin" });
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, resourceId: id, action: { startsWith: "CONTACT_SCREENING" } } })).toBe(3);
  });

  it("a merge takes the results along, and an open possible match stays open", async () => {
    const [master, dup] = [await contact("ZZ UX TEST Three"), await contact("ZZ UX TEST Three B")];
    await add(master.id, "CLEAR", "2026-03-02");
    await add(dup.id, "POSSIBLE_MATCH");
    await mergeContacts(staff.ctx, { masterContactId: master.id, sourceContactIds: [dup.id], idempotencyKey: "screening-merge", matchingReasons: [] });
    expect(await listContactScreenings(staff.ctx, { contactId: master.id })).toHaveLength(2);
    expect(await status(master.id)).toBe("Possible match");
    expect(await status(dup.id)).toBeUndefined();
  });
});
