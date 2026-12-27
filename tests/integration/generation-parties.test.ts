// @vitest-environment node
import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { Party } from "@/lib/templates/party/party-types";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { checkPicks } from "@/server/generation/people/check-picks";
import { loadCompanyParties } from "@/server/generation/people/load-company-parties";
import { loadPartyRows } from "@/server/generation/people/load-party-rows";
import { loadPickedPeople } from "@/server/generation/people/load-picked-people";
import { searchPartyContacts } from "@/server/generation/people/search-party-contacts";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Made-up people only ("ZZ UX TEST"). No ID number is real.
const GRANTS: [string, "READ"][] = [
  ["companies", "READ"],
  ["contacts", "READ"],
];
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, grants: [string, "READ"][] = GRANTS) {
  const user = await makeVaultUser(label, grants);
  workspaces.push(user.workspaceId);
  return user;
}

async function contact(workspaceId: string, fullName: string, contactType: "INDIVIDUAL" | "CORPORATE" = "INDIVIDUAL") {
  return db.contact.create({ data: { workspaceId, fullName, contactType } });
}

describe("generation parties (integration)", () => {
  it("lists one person once across officers and shareholders", async () => {
    const user = await setup("parties-merge");
    const ana = await contact(user.workspaceId, "ZZ UX TEST Ana");
    await db.companyOfficer.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, role: "DIRECTOR", name: "ZZ UX TEST Ana", contactId: ana.id, isCurrent: true } });
    await db.companyShareholder.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, name: "ZZ UX TEST Ana", contactId: ana.id, numberOfShares: BigInt(100), isCurrent: true } });
    const parties = await loadCompanyParties(user.ctx, user.company.id);
    expect(parties.officers.map((party) => party.key)).toEqual(["contact:" + ana.id]);
    expect(parties.shareholders.map((party) => party.key)).toEqual(["contact:" + ana.id]);
    expect(parties.officers[0]?.roles).toEqual(["DIRECTOR"]);
  });

  it("flags a corporate shareholder", async () => {
    const user = await setup("parties-corporate");
    await db.companyShareholder.create({
      data: { workspaceId: user.workspaceId, companyId: user.company.id, name: "ZZ UX TEST Holdco Pte Ltd", shareholderType: "CORPORATE", numberOfShares: BigInt(50), isCurrent: true },
    });
    const parties = await loadCompanyParties(user.ctx, user.company.id);
    expect(parties.shareholders[0]?.corporate).toBe(true);
  });

  it("does not find another workspace's company", async () => {
    const mine = await setup("parties-mine");
    const other = await setup("parties-other");
    await expect(loadPartyRows(mine.ctx, other.company.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("keeps ID numbers and hashes out of the browser result", async () => {
    const user = await setup("parties-no-ids");
    await db.companyOfficer.create({
      data: { workspaceId: user.workspaceId, companyId: user.company.id, role: "SECRETARY", name: "ZZ UX TEST Ben", ...idNumberFields("T0000007Z"), isCurrent: true },
    });
    const parties = await loadCompanyParties(user.ctx, user.company.id);
    for (const secret of [...Object.values(idNumberFields("T0000007Z")).filter((value) => value && value.length > 1), "0007"]) expect(JSON.stringify(parties)).not.toContain(secret);
  });

  it("refuses a pick the company does not list, and a single picker with two people", async () => {
    const user = await setup("parties-check");
    const officer = await db.companyOfficer.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, role: "DIRECTOR", name: "ZZ UX TEST Cy", isCurrent: true } });
    const base = { companyIds: [user.company.id] };
    await expect(checkPicks(user.ctx, { ...base, picks: { [user.company.id]: { selectedDirector: ["officer:" + officer.id] } } })).resolves.toBeUndefined();
    await expect(checkPicks(user.ctx, { ...base, picks: { [user.company.id]: { selectedDirector: ["officer:gone"] } } })).rejects.toBeInstanceOf(ValidationError);
    await expect(checkPicks(user.ctx, { ...base, picks: { [user.company.id]: { selectedDirector: ["officer:" + officer.id, "officer:" + officer.id] } } })).rejects.toBeInstanceOf(ValidationError);
    await expect(checkPicks(user.ctx, { ...base, picks: { [user.company.id]: { "not.a.tag": ["officer:" + officer.id] } } })).rejects.toBeInstanceOf(ValidationError);
  });

  it("needs contacts:read for a contact the company does not list", async () => {
    const user = await setup("parties-contact-read", [["companies", "READ"]]);
    const stranger = await contact(user.workspaceId, "ZZ UX TEST Dee");
    const picks = { [user.company.id]: { "repeat.contacts.applicant": ["contact:" + stranger.id] } };
    await expect(checkPicks(user.ctx, { picks, companyIds: [user.company.id] })).rejects.toBeInstanceOf(PermissionError);
  });

  it("tells two contacts of one name apart by e-mail or company", async () => {
    const user = await setup("parties-search-detail");
    const first = await contact(user.workspaceId, "ZZ UX TEST Twin");
    const second = await contact(user.workspaceId, "ZZ UX TEST Twin");
    await db.contactDetail.create({ data: { workspaceId: user.workspaceId, contactId: first.id, detailType: "EMAIL", value: "zz.twin@example.test" } });
    await db.companyContact.create({ data: { workspaceId: user.workspaceId, contactId: second.id, companyId: user.company.id, relationship: "Secretary" } });
    const found = await searchPartyContacts(user.ctx, { search: "ux test twin" });
    const company = await db.company.findUniqueOrThrow({ where: { id: user.company.id } });
    expect(found.find((party) => party.key === "contact:" + first.id)?.detail).toBe("zz.twin@example.test");
    expect(found.find((party) => party.key === "contact:" + second.id)?.detail).toBe(company.name);
  });

  it("names a single picker in words when two people are picked", async () => {
    const user = await setup("parties-single-words");
    const picks = { [user.company.id]: { selectedDirector: ["officer:a", "officer:b"] } };
    await expect(checkPicks(user.ctx, { picks, companyIds: [user.company.id] })).rejects.toThrow("Choose one person only for Director.");
  });

  it("finds contacts by name and never by ID number", async () => {
    const user = await setup("parties-search");
    const eve = await contact(user.workspaceId, "ZZ UX TEST Eve Search");
    const found: Party[] = await searchPartyContacts(user.ctx, { search: "eve search" });
    expect(found.map((party) => party.key)).toContain("contact:" + eve.id);
    expect(found.find((party) => party.key === "contact:" + eve.id)?.sources).toEqual(["contacts"]);
    await expect(searchPartyContacts(user.ctx, { search: " e " })).rejects.toBeInstanceOf(ValidationError);
    const none = await setup("parties-search-none", [["companies", "READ"]]);
    await expect(searchPartyContacts(none.ctx, { search: "eve" })).rejects.toBeInstanceOf(PermissionError);
  });

  it("prints a picked contact in the single pick instead of the primary contact", async () => {
    const user = await setup("parties-single");
    const fay = await contact(user.workspaceId, "ZZ UX TEST Fay Single");
    const items = await loadPickedPeople(user.ctx, {
      companyId: user.company.id,
      keys: ["contact:" + fay.id],
      rule: partyRule("selectedContact")!,
    });
    expect(items[0]?.values["selectedContact.name"]).toBe("ZZ UX TEST Fay Single");
    expect(items[0]?.key).toBe("contact:" + fay.id);
  });

  it("fails an item whose picked person has gone", async () => {
    const user = await setup("parties-gone");
    await expect(
      loadPickedPeople(user.ctx, { companyId: user.company.id, keys: ["officer:missing"], rule: partyRule("repeat.directors")! }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
