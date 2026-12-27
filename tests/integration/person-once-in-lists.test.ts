// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { addedPick } from "@/lib/templates/party/added-pick";
import { offeredParties } from "@/lib/templates/party/offered-parties";
import { offeredTo } from "@/lib/templates/party/offered-to";
import { partyRule } from "@/lib/templates/party/party-rule";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { checkPicks } from "@/server/generation/people/check-picks";
import { loadCompanyParties } from "@/server/generation/people/load-company-parties";
import { loadCompanyPeople } from "@/server/generation/people/load-company-people";
import { readPickedPeople } from "@/server/generation/people/read-picked-people";
import { defaultPeople } from "@/server/generation/repeats/default-people";
import { loadSignPeople } from "@/server/generation/signing/load-sign-people";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";
import { makeRecordContact } from "./helpers/make-record-contact";

const NAME = "ZZ UX TEST Look Director Two";
let t: Awaited<ReturnType<typeof makeGenerateFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeGenerateFixture("person-once");
}, 60_000);
afterAll(async () => deleteTestWorkspace(db, t.ws.id));

// Regression (S4): shares that were typed with a name only were the director's of that name, and their paper asked that one's email.
it("shares typed by name stand by themselves and say why, and neither print nor ask the director of that name", async () => {
  const companyId = t.companies[0]!.id;
  const contact = await makeRecordContact(t.ws.id, { name: NAME, email: "zz.two@example.com" });
  await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId, contactId: contact.id, name: NAME, role: "DIRECTOR", ...idNumberFields("T7654321Z") } });
  const holding = await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId, name: NAME, shareholderType: "INDIVIDUAL", shareClass: "ORDINARY", numberOfShares: 10, address: "1 ZZ Road" } });
  const [asDirector, asHolder] = ["contact:" + contact.id, "shareholder:" + holding.id];
  const { officers, shareholders } = await loadCompanyParties(t.full, companyId);
  const rule = partyRule("repeat.contacts")!;
  const listed = offeredTo({ officers: offeredParties(rule, "officers", officers), shareholders: offeredParties(rule, "shareholders", shareholders) }).filter(({ name }) => name === NAME);
  expect(listed.map(({ key, roles }) => [key, roles])).toEqual([[asDirector, ["Director"]], [asHolder, ["Shareholder"]]]);
  expect(listed[1]!.detail).toBe("recorded by name only, 1 ZZ Road");
  expect((await loadCompanyPeople(t.full, companyId))!.filter(({ name }) => name === NAME).map(({ key, roles }) => [key, roles])).toEqual([[asDirector, ["Director"]], [asHolder, ["Shareholder"]]]);

  const { items } = await readPickedPeople(t.full, { companyId, keys: [asDirector, asHolder], rule });
  expect(items.map(({ values }) => values["contact.email"] || "")).toEqual(["zz.two@example.com", ""]);
  const asked = await loadSignPeople(t.full, companyId, listed);
  expect(asked.map(({ people, source }) => [people.map(({ key }) => key), source.email, source.address, source.contactId])).toEqual([[[asDirector], "zz.two@example.com", expect.anything(), contact.id], [[asHolder], "", "", null]]);
  await checkPicks(t.full, { companyIds: [companyId], picks: { [companyId]: { "repeat.shareholders": [asHolder], "repeat.contacts": [asDirector, asHolder] } } });
}, 60_000);

// Counterexample found (review): a shareholder with a passport was joined to the director of the same name, and printed with the director's nationality, NRIC and email.
it("a director and a shareholder of one name with other details stay two, told apart in words, and each prints and signs as themselves", async () => {
  const companyId = t.companies[1]!.id;
  const contact = await makeRecordContact(t.ws.id, { name: NAME, email: "zz.one@example.com", idNumber: "S1234567D", nationality: "Singaporean", fullAddress: "1 ZZ Road" });
  await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId, contactId: contact.id, name: NAME, role: "DIRECTOR" } });
  const holding = await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId, name: NAME, shareholderType: "INDIVIDUAL", identificationType: "PASSPORT", idNumberPrefix: "K", idNumberLast4: "777Z", nationality: "Malaysian", numberOfShares: 10, address: "99 ZZ Elsewhere" } });
  const listed = (await loadCompanyPeople(t.full, companyId))!.filter(({ name }) => name === NAME);
  expect(listed.map(({ key, roles, detail }) => [key, roles, detail])).toEqual([
    ["contact:" + contact.id, ["Director"], "NRIC no. S••••567D"],
    ["shareholder:" + holding.id, ["Shareholder"], "Passport no. K••••777Z"],
  ]);
  const { items } = await readPickedPeople(t.full, { companyId, keys: listed.map(({ key }) => key), rule: partyRule("repeat.contacts")! });
  expect(items.map(({ values }) => [values["contact.nationality"], values["contact.email"] || ""])).toEqual([["", "zz.one@example.com"], ["Malaysian", ""]]);
  const asked = await loadSignPeople(t.full, companyId, listed);
  expect(asked.map(({ people, source }) => [people.map(({ key }) => key), source.email])).toEqual([[["contact:" + contact.id], "zz.one@example.com"], [["shareholder:" + holding.id], ""]]);
}, 60_000);

// The rule of the whole app: one person only by the same contact, or by the same ID number under the same name.
it("two entries with other contacts and other ID numbers, or none, never mix: not in a list, nor on paper, nor in an email, nor as one signer", async () => {
  const companyId = t.companies[1]!.id;
  const own = { a: await makeRecordContact(t.ws.id, { name: NAME, email: "zz.a@example.com" }), b: await makeRecordContact(t.ws.id, { name: NAME, email: "zz.b@example.com" }) };
  const entry = (at: "a" | "b") => fc.record({ post: fc.constantFrom("DIRECTOR", "SECRETARY", "SHARES"), name: fc.constantFrom(NAME, NAME.toLowerCase(), "ZZ UX TEST Other"), contact: fc.boolean(), hash: fc.boolean(), nationality: fc.constantFrom(null, "Singaporean"), address: fc.constantFrom(null, "1 ZZ Road") }).map((one) => ({ ...one, at }));
  type Entry = { at: "a" | "b"; post: string; name: string; contact: boolean; hash: boolean; nationality: string | null; address: string | null };
  const plain = { name: NAME, hash: false, nationality: null, address: null };
  await fc.assert(
    fc.asyncProperty(fc.tuple(entry("a"), entry("b")), async (pair: [Entry, Entry]) => {
      await db.companyOfficer.deleteMany({ where: { companyId } });
      await db.companyShareholder.deleteMany({ where: { companyId } });
      const entries = [];
      for (const one of pair) {
        const data = { workspaceId: t.ws.id, companyId, name: one.name, contactId: one.contact ? own[one.at].id : null, ...idNumberFields(one.hash ? { a: "S1234567D", b: "S7654321Z" }[one.at] : null), nationality: one.nationality, address: one.address };
        const record = one.post === "SHARES" ? "shareholder:" + (await db.companyShareholder.create({ data: { ...data, shareholderType: "INDIVIDUAL", numberOfShares: 10 } })).id : "officer:" + (await db.companyOfficer.create({ data: { ...data, role: one.post as "DIRECTOR" } })).id;
        entries.push({ record, key: one.contact ? "contact:" + own[one.at].id : record, email: one.contact ? "zz." + one.at + "@example.com" : "", tag: one.post === "SHARES" ? "repeat.shareholders" : "repeat.contacts" });
      }
      const people = (await loadCompanyPeople(t.full, companyId))!;
      expect(people.map(({ key }) => key).sort()).toEqual(entries.map(({ key }) => key).sort());
      for (const { key, record, email } of entries) {
        for (const one of [key, record]) {
          const { items } = await readPickedPeople(t.full, { companyId, keys: [addedPick(one)], rule: partyRule("repeat.contacts")! });
          expect(items.map(({ values }) => values["contact.email"] || "")).toEqual([email]);
        }
        const { items: shares } = await readPickedPeople(t.full, { companyId, keys: [key], rule: partyRule("repeat.shareholders")! });
        expect(shares.map(({ recordKey }) => recordKey)).toEqual(record.startsWith("shareholder:") ? [record] : []);
      }
      const asked = await loadSignPeople(t.full, companyId, entries.flatMap(({ key, record }, at) => [...new Set([key, record])].map((one) => ({ key: one, name: pair[at]!.name }))));
      expect(asked.map((group) => [group.people.map(({ key }) => key), group.source.email])).toEqual(entries.map(({ key, record, email }) => [[...new Set([key, record])], email]));
      const holders = await defaultPeople(t.full, companyId, partyRule("repeat.shareholders")!);
      expect(holders.sort()).toEqual(entries.filter(({ record }) => record.startsWith("shareholder:")).map(({ key }) => key).sort());
    }),
    { numRuns: 60, seed: 20261228, examples: [[[{ ...plain, at: "a", post: "DIRECTOR", contact: true }, { ...plain, at: "b", post: "SHARES", contact: false }]], [[{ ...plain, at: "a", post: "DIRECTOR", contact: true }, { ...plain, at: "b", post: "SHARES", contact: true }]]] },
  );
}, 120_000);
