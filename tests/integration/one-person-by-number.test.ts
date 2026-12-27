// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getCompany } from "@/server/companies/get-company";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { listOfficerGroups } from "@/server/esigning/list-officer-groups";
import { loadCompanyPeople } from "@/server/generation/people/load-company-people";
import { loadSignPeople } from "@/server/generation/signing/load-sign-people";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";

const NAME = "ZZ UX TEST Tan Mei Ling";
let t: Awaited<ReturnType<typeof makeGenerateFixture>>;
let companyId = "";
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeGenerateFixture("one-by-number");
  companyId = t.companies[0]!.id;
}, 60_000);
beforeEach(async () => {
  await db.companyOfficer.deleteMany({ where: { companyId } });
  await db.companyShareholder.deleteMany({ where: { companyId } });
});
afterAll(async () => deleteTestWorkspace(db, t.ws.id));

// How many people the lists, the company's page, e-signing's officers and an envelope's signers make of a director, a secretary and a holding.
async function peopleOf(one: [name: string, number: string], two: [name: string, number: string]) {
  const base = { workspaceId: t.ws.id, companyId };
  const post = (role: "DIRECTOR" | "SECRETARY", [name, number]: [string, string]) => db.companyOfficer.create({ data: { ...base, role, name, ...idNumberFields(number) } });
  const officers = [await post("DIRECTOR", one), await post("SECRETARY", two)];
  const holding = await db.companyShareholder.create({ data: { ...base, name: two[0], shareholderType: "INDIVIDUAL", numberOfShares: 10, ...idNumberFields(two[1]) } });
  const company = await getCompany(t.full, { companyId });
  const signs = await loadSignPeople(t.full, companyId, [...officers.map(({ id, name }) => ({ key: "officer:" + id, name })), { key: "shareholder:" + holding.id, name: holding.name }]);
  return [
    (await loadCompanyPeople(t.full, companyId))!.length,
    new Set([...company.officers, ...company.shareholders].map(({ personKey }) => personKey)).size,
    (await listOfficerGroups(t.full, companyId)).length + 1,
    signs.length,
  ];
}

// Counterexamples found (review): "-", a mask, or one number typed for two people by mistake made them one signer. A full stop after a number parts one person here, and the company's page asks (same-person-question.test.ts).
it.each([
  ["one number, typed in other ways", [NAME, "S1234567D"], ["TAN Mei Ling, ZZ UX TEST", "s1234 567-d"], 1],  ["one number under two names", [NAME, "S1234567D"], ["ZZ UX TEST Lim", "S1234567D"], 2],
] as const)("%s", async (_, one, two, people) => {
  expect(await peopleOf([...one], [...two])).toEqual([people, people, people + 1, people]);
});

it("a full stop after a number says nothing, so it joins nobody by itself", async () => {
  expect(await peopleOf([NAME, "S1234567D"], [NAME, "S1234567D."])).toEqual([3, 3, 3, 3]);
});

it.each(["-", "N/A", "NIL", "TBC", "000000000"])("“%s” is nobody's number, even under one name", async (number) => {
  expect(await peopleOf([NAME, number], [NAME, number])).toEqual([3, 3, 3, 3]);
});
