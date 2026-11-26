import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";
import { COMPANIES } from "./company-data";

/** The eight companies and their registered-office addresses. */
export async function seedCompanies(client: Client): Promise<void> {
  await insertRows(client, "companies", COMPANIES.map((c) => ({
    id: fxid("co", c.n),
    tenantId: TENANT_ID,
    uen: c.uen,
    name: c.name,
    entityType: c.entityType,
    status: c.status,
    statusDate: c.statusDate,
    incorporationDate: c.incorporationDate,
    registrationDate: c.incorporationDate,
    financialYearEndDay: c.fyeDay,
    financialYearEndMonth: c.fyeMonth,
    primarySsicCode: c.ssic,
    primarySsicDescription: c.ssicDescription,
    homeCurrency: "SGD",
    paidUpCapitalCurrency: "SGD",
    paidUpCapitalAmount: c.paidUp,
    issuedCapitalCurrency: "SGD",
    issuedCapitalAmount: c.paidUp,
    hasCharges: c.n === 2,
    active_charge_count: c.n === 2 ? 1 : 0,
    createdAt: NOW,
    updatedAt: NOW,
  })));

  await insertRows(client, "company_addresses", COMPANIES.map((c) => ({
    id: fxid("addr", c.n),
    companyId: fxid("co", c.n),
    addressType: "REGISTERED_OFFICE",
    block: c.address.block,
    streetName: c.address.street,
    level: null,
    unit: null,
    buildingName: null,
    postalCode: c.address.postal,
    country: "SINGAPORE",
    fullAddress: c.address.full,
    effectiveFrom: c.incorporationDate,
    effectiveTo: null,
    isCurrent: true,
    createdAt: NOW,
    updatedAt: NOW,
  })));
}
