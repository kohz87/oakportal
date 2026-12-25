import "./load-test-env";
import fc from "fast-check";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { isInOffice } from "@/lib/companies/is-in-office";
import { db } from "@/lib/db/client";
import { applyCompanyOfficer } from "@/server/intake/appliers/apply-company-officer";
import { OFFICER_CESSATION_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import type { FieldForApply, ProposalForApply } from "@/server/intake/appliers/intake-applier";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { resolveRepresentatives } from "@/server/agreements/resolve-representatives";
import { addOfficer } from "@/server/companies/add-officer";
import { endOfficer } from "@/server/companies/end-officer";
import { removeOfficerEnd } from "@/server/companies/remove-officer-end";
import { getCompany } from "@/server/companies/get-company";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { listCompanies } from "@/server/companies/list-companies";
import { listOfficerGroups } from "@/server/esigning/list-officer-groups";
import { loadOakDocPeople } from "@/server/generation/load-oak-doc-people";
import { loadCompanyParties } from "@/server/generation/people/load-company-parties";
import { loadCompanyPeople } from "@/server/generation/sources/load-company-people";
import { loadCompanySummaries } from "@/server/generation/sources/load-company-summaries";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [["companies", "READ"], ["companies", "CREATE"], ["companies", "UPDATE"], ["contacts", "READ"], ["billing", "READ"], ["templates", "READ"], ["generation", "READ"]];
const COMPANY = "ZZ UX TEST Lantern Pte. Ltd.";
let ctx: Ctx;
let companyId: string;
const ids: Record<string, string> = {};

const on = (day: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(day + "T09:00:00+08:00") });

// Who each reader takes for an officer in office.
async function everyReader(): Promise<Record<string, string[]>> {
  const nameOf = (id: string) => Object.keys(ids).find((name) => ids[name] === id) ?? id;
  const view = await getCompany(ctx, { companyId });
  const listed = await listCompanies(ctx, { search: COMPANY, sort: { key: "officerCount", dir: "desc" } });
  const mayRepresent: string[] = [];
  for (const [name, id] of Object.entries(ids)) await resolveRepresentatives(ctx, companyId, [id], [id]).then(() => mayRepresent.push(name), () => undefined);
  const readers: Record<string, string[]> = {
    signers: (await listOfficerGroups(ctx, companyId)).flat().map(nameOf),
    snapshot: (await loadCompanySnapshot(ctx, companyId)).company.officers.map((one) => one.name),
    wordPeople: (await loadOakDocPeople(ctx, { companyId, documentId: "none" })).officers.map((one) => one.name),
    documentPeople: (await loadCompanyPeople(ctx, companyId)).people.map((one) => one.name),
    documentPicker: (await loadCompanyParties(ctx, companyId)).officers.map((one) => one.name),
    summary: (await loadCompanySummaries(ctx, { companyIds: [companyId] }))[companyId]!.directors,
    agreement: (await listAgreementFormOptions(ctx, companyId)).officers.map((one) => one.name),
    representatives: mayRepresent,
    companyPage: view.officers.filter((one) => one.isCurrent).map((one) => one.name),
  };
  const sorted = Object.fromEntries(Object.entries(readers).map(([reader, names]) => [reader, [...names].sort()]));
  expect(listed.rows[0]!.officerCount).toBe(sorted.signers!.length);
  expect(view.company.currentOfficerCount).toBe(sorted.signers!.length);
  return sorted;
}

const everyoneSees = async (names: string[]) => {
  const seen = await everyReader();
  expect(seen).toEqual(Object.fromEntries(Object.keys(seen).map((reader) => [reader, names])));
};

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const ws = await makeWorkspace("in-office");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  companyId = (await db.company.create({ data: { workspaceId: ws.id, uen: "202699123K", name: COMPANY } })).id;
  on("2026-12-25");
  for (const [name, appointmentDate] of [["Ann", "2020-01-05"], ["Ben", "2020-01-05"], ["Dana", "2027-02-28"]] as const) {
    ids[name] = (await addOfficer(ctx, { companyId, role: "DIRECTOR", name, appointmentDate })).id;
  }
  await endOfficer(ctx, { companyId, officerId: ids.Ben, cessationDate: "2027-03-31" });
});
afterEach(() => vi.useRealTimers());
afterAll(() => deleteTestWorkspace(db, ctx.workspaceId));

describe("a director with a date in the future", () => {
  it.each([
    ["2026-12-25", ["Ann", "Ben"]],
    ["2027-02-27", ["Ann", "Ben"]],
    ["2027-02-28", ["Ann", "Ben", "Dana"]],
    ["2027-03-30", ["Ann", "Ben", "Dana"]],
    ["2027-03-31", ["Ann", "Dana"]],
    ["2027-04-01", ["Ann", "Dana"]],
  ])("on %s documents, signers, agreements, the lists and the company page all name %j", async (day, names) => {
    on(day);
    await everyoneSees(names);
  });

  it("the agent's way of ending one follows the same dates", async () => {
    on("2026-12-25");
    const eve = (await addOfficer(ctx, { companyId, role: "DIRECTOR", name: "Eve", appointmentDate: "2021-01-01" })).id;
    ids.Eve = eve;
    const proposal = { changes: { companyId, officerId: eve, from: { role: "DIRECTOR", cessationDay: null } } } as unknown as ProposalForApply;
    const field = { fieldKey: OFFICER_CESSATION_KEY, status: "ACCEPTED", incomingValue: "2027-01-10", finalValue: "2027-01-10" } as unknown as FieldForApply;
    await applyCompanyOfficer(ctx, proposal, [field]);
    await everyoneSees(["Ann", "Ben", "Eve"]);
    on("2027-01-10");
    await everyoneSees(["Ann", "Ben"]);
    await db.companyOfficer.delete({ where: { id: eve } });
    delete ids.Eve;
  });

  it("an end date still to come can be taken back, and one that has come cannot", async () => {
    on("2026-12-25");
    const fay = (await addOfficer(ctx, { companyId, role: "DIRECTOR", name: "Fay", appointmentDate: "2021-01-01" })).id;
    ids.Fay = fay;
    await expect(removeOfficerEnd(ctx, { companyId, officerId: fay })).rejects.toThrow("still to come");
    await endOfficer(ctx, { companyId, officerId: fay, cessationDate: "2027-01-10" });
    await removeOfficerEnd(ctx, { companyId, officerId: fay });
    on("2027-01-10");
    await everyoneSees(["Ann", "Ben", "Fay"]);
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ctx.workspaceId, action: "COMPANY_OFFICER_END_REMOVED" } });
    expect([(entry.before as { cessationDate: string }).cessationDate.slice(0, 10), (entry.after as { cessationDate: null }).cessationDate]).toEqual(["2027-01-10", null]);
    // On the day itself they have left: the date stays.
    await endOfficer(ctx, { companyId, officerId: fay, cessationDate: "2027-01-10" });
    await expect(removeOfficerEnd(ctx, { companyId, officerId: fay })).rejects.toThrow("still to come");
    await expect(removeOfficerEnd({ ...ctx, roleId: (await makeRole(ctx.workspaceId, [["companies", "READ"]])).id }, { companyId, officerId: fay })).rejects.toThrow("permission");
    await everyoneSees(["Ann", "Ben"]);
    await db.companyOfficer.delete({ where: { id: fay } });
    delete ids.Fay;
  });

  it("the query and the function are one rule, for any dates, flag and day", async () => {
    const other = await db.company.create({ data: { workspaceId: ctx.workspaceId, uen: "202699124K", name: "ZZ UX TEST Any dates" } });
    const at = (offset: number) => new Date(Date.UTC(2026, 11, 20 + offset));
    const offsets = [null, 0, 1, 2, 3];
    const rows = offsets.flatMap((from) => offsets.flatMap((to) => [true, false].map((isCurrent) => ({ appointmentDate: from === null ? null : at(from), cessationDate: to === null ? null : at(to), isCurrent }))));
    await db.companyOfficer.createMany({ data: rows.map((row, index) => ({ ...row, workspaceId: ctx.workspaceId, companyId: other.id, role: "DIRECTOR" as const, name: "Officer " + index })) });
    const stored = await db.companyOfficer.findMany({ where: { companyId: other.id } });
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: -1, max: 4 }), async (offset) => {
        const found = await db.companyOfficer.findMany({ where: { companyId: other.id, ...inOfficeWhere(at(offset)) }, select: { id: true } });
        expect(found.map((row) => row.id).sort()).toEqual(stored.filter((row) => isInOffice(row, at(offset))).map((row) => row.id).sort());
      }),
      { numRuns: 12 },
    );
  });
});
