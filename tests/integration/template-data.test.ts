import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import { loadTemplateData } from "@/server/generation/load-template-data";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

describe("template data for a company", () => {
  it("resolves every catalogue key and repeat field, and never carries a full ID number", async () => {
    const staff = await makeVaultUser("template-data", []);
    const { workspaceId, company, ctx } = staff;
    await db.workspace.update({
      where: { id: workspaceId },
      data: { firmAddress: "10 Anson Road, #20-01, Singapore 079903", firmUen: "201912345K" },
    });
    await db.company.update({
      where: { id: company.id },
      data: {
        entityType: "PRIVATE_LIMITED",
        status: "LIVE",
        homeCurrency: "SGD",
        paidUpCapitalCents: BigInt(120000),
        issuedCapitalCents: BigInt(120000),
        incorporationDate: new Date("2018-03-14T00:00:00Z"),
        lastAgmDate: new Date("2026-06-30T00:00:00Z"),
        financialYearEndDay: 31,
        financialYearEndMonth: 12,
        isGstRegistered: true,
        gstRegistrationNumber: "ZZ-GST-1",
        gstRegistrationDate: new Date("2020-01-01T00:00:00Z"),
        primarySsicCode: "62011",
        primarySsicDescription: "Software",
        secondarySsicCode: "70201",
        secondarySsicDescription: "Consultancy",
      },
    });
    await db.companyAuditor.create({ data: { workspaceId, companyId: company.id, name: "ZZ UX TEST Audit LLP", address: "1 ZZ Street" } });
    await db.shareCapital.create({ data: { workspaceId, companyId: company.id, shareClass: "ORDINARY", numberOfShares: BigInt(120000), totalValueCents: BigInt(120000) } });
    // The company's last year end that has passed, whatever day the test runs.
    const lastYear = new Date(Date.now() + 8 * 3600_000).getUTCFullYear() - 1;
    await db.companyDirectorFee.create({ data: { workspaceId, companyId: company.id, financialYearEnd: new Date(lastYear + "-12-31T00:00:00Z"), amountCents: BigInt(2400000), currency: "SGD" } });
    await db.companyAddress.create({
      data: {
        workspaceId,
        companyId: company.id,
        addressType: "REGISTERED_OFFICE",
        block: "8",
        streetName: "Holland Hill",
        level: "12",
        unit: "03",
        buildingName: "ZZ Court",
        postalCode: "278742",
        fullAddress: "8 Holland Hill, #12-03, Singapore 278742",
      },
    });
    await db.companyOfficer.create({
      data: {
        workspaceId,
        companyId: company.id,
        role: "DIRECTOR",
        name: "Mei Ling Tan",
        idNumberPrefix: "S",
        idNumberLast4: "312D",
        nationality: "Singaporean",
        address: "1 Harbour Way, Singapore 018989",
        appointmentDate: new Date("2018-03-14T00:00:00Z"),
      },
    });
    // A second of each, so that "more than one" has a value.
    await db.companyOfficer.create({ data: { workspaceId, companyId: company.id, role: "DIRECTOR", name: "ZZ Second Director", appointmentDate: new Date("2019-03-14T00:00:00Z") } });
    await db.companyShareholder.create({ data: { workspaceId, companyId: company.id, name: "ZZ Second Holder", numberOfShares: BigInt(1), percentageHeld: 0 } });
    await db.companyShareholder.create({
      data: { workspaceId, companyId: company.id, name: "Mei Ling Tan", numberOfShares: BigInt(120000), percentageHeld: 100 },
    });
    const contact = await db.contact.create({ data: { workspaceId, fullName: "Mei Ling Tan" } });
    await db.companyContact.create({
      data: { workspaceId, companyId: company.id, contactId: contact.id, relationship: "Director", isPrimary: true },
    });
    await db.contactDetail.createMany({
      data: [
        { workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
        { workspaceId, contactId: contact.id, detailType: "PHONE", value: "+65 6555 0142", isPrimary: true },
      ],
    });

    const data = await loadTemplateData(ctx, company.id);
    const scope = { data, aliases: {} };
    for (const entry of PLACEHOLDER_CATALOGUE) {
      expect(formatTokenValue(lookupPath(scope, entry.key)), entry.key).not.toBeNull();
    }
    for (const block of REPEAT_BLOCKS) {
      const first = (data[block.list] as unknown[])[0];
      for (const field of block.fields) {
        expect(formatTokenValue(lookupPath({ data, aliases: { [block.alias]: first } }, field.key)), field.key).not.toBeNull();
      }
    }
    const workspace = await db.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
    expect(lookupPath(scope, "firm.name")).toBe(workspace.name);
    expect(lookupPath(scope, "firm.address")).toBe("10 Anson Road, #20-01, Singapore 079903");
    expect(lookupPath(scope, "firm.uen")).toBe("201912345K");
    expect(lookupPath(scope, "company.entityType")).toBe("Private limited");
    expect(JSON.stringify(data)).not.toContain("S3");
    await deleteTestWorkspace(db, workspaceId);
  });
});
