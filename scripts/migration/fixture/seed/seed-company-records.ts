import type { Client } from "pg";
import { fxid, NOW } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";

/** Former names, officers, shareholders, share capital, charges, contact links and staff assignments. */
export async function seedCompanyRecords(client: Client): Promise<void> {
  await insertRows(client, "company_former_names", [
    { id: fxid("fn", 1), companyId: fxid("co", 1), formerName: "Kopi Lane Trading Pte. Ltd.", effectiveFrom: "2019-03-14", effectiveTo: "2021-06-30", sourceDocumentId: fxid("doc", 1), createdAt: NOW },
    { id: fxid("fn", 2), companyId: fxid("co", 2), formerName: "Harbourline Freight Pte. Ltd.", effectiveFrom: "2018-07-02", effectiveTo: "2020-01-15", sourceDocumentId: null, createdAt: NOW },
  ]);

  await insertRows(client, "share_capital", [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    id: fxid("sc", n), companyId: fxid("co", n), shareClass: "ORDINARY", currency: "SGD",
    numberOfShares: 100000, parValue: "1.00", totalValue: "100000.00", isPaidUp: true, isTreasury: false,
    effectiveDate: "2020-01-01", sourceDocumentId: null, createdAt: NOW, updatedAt: NOW,
  })));

  const officer = (n: number, companyN: number, contactN: number, role: string, name: string, idType: string | null, idNumber: string | null, current: boolean): Row => ({
    id: fxid("off", n), companyId: fxid("co", companyN), contactId: fxid("ct", contactN), role, name,
    identificationType: idType, identificationNumber: idNumber, nationality: null, address: null,
    appointmentDate: "2019-03-14", cessationDate: current ? null : "2024-12-31", isCurrent: current,
    sourceDocumentId: companyN === 1 ? fxid("doc", 1) : null, createdAt: NOW, updatedAt: NOW,
  });
  await insertRows(client, "company_officers", [
    officer(1, 1, 1, "DIRECTOR", "Mei Ling Tan", "NRIC", "S8812345D", true),
    officer(2, 1, 2, "SECRETARY", "Daniel Ong Wei Jie", "NRIC", "S 8812345 D", true),
    officer(3, 2, 4, "MANAGING_DIRECTOR", "Siti Rahimah Yusof", "NRIC", "S9123456H", true),
    officer(4, 2, 5, "DIRECTOR", "Chen Wei Ling", "PASSPORT", "E1234567X", true),
    officer(5, 3, 3, "DIRECTOR", "Arjun Nair", "FIN", "G3456789K", true),
    officer(6, 4, 6, "DIRECTOR", "Rajesh Kumar", "NRIC", "S7654321G", true),
    officer(7, 4, 7, "DIRECTOR", "Grace Koh Hui Min", "NRIC", "S9988776C", false),
    officer(8, 5, 10, "DIRECTOR", "Marina Wave Holdings Pte. Ltd.", "UEN", "201700123Z", true),
    officer(9, 6, 8, "DIRECTOR", "Hafiz Ismail", "FIN", "G8765432N", true),
    officer(10, 7, 9, "CEO", "Priya Devi Raman", "PASSPORT", "K7788990P", true),
    officer(11, 8, 4, "LIQUIDATOR", "Siti Rahimah Yusof", "NRIC", "S9123456H", false),
  ]);

  const holder = (n: number, companyN: number, contactN: number, name: string, type: string, idType: string | null, idNumber: string | null, shares: number, pct: string): Row => ({
    id: fxid("sh", n), companyId: fxid("co", companyN), contactId: fxid("ct", contactN), name,
    shareholderType: type, isNominee: false, identificationType: idType, identificationNumber: idNumber,
    nationality: null, placeOfOrigin: null, address: null, shareClass: "ORDINARY", numberOfShares: shares,
    percentageHeld: pct, currency: "SGD", allotmentDate: "2019-03-14", transferDate: null, isCurrent: true,
    sourceDocumentId: null, createdAt: NOW, updatedAt: NOW,
  });
  await insertRows(client, "company_shareholders", [
    holder(1, 1, 1, "Mei Ling Tan", "INDIVIDUAL", "NRIC", "S8812345D", 60000, "60.00"),
    holder(2, 1, 3, "Arjun Nair", "INDIVIDUAL", "FIN", "G3456789K", 40000, "40.00"),
    holder(3, 2, 4, "Siti Rahimah Yusof", "INDIVIDUAL", "NRIC", "S9123456H", 70000, "70.00"),
    holder(4, 2, 5, "Chen Wei Ling", "INDIVIDUAL", "PASSPORT", "E1234567X", 30000, "30.00"),
    holder(5, 3, 3, "Arjun Nair", "INDIVIDUAL", "FIN", "G3456789K", 100000, "100.00"),
    holder(6, 5, 10, "Marina Wave Holdings Pte. Ltd.", "CORPORATE", "UEN", "201700123Z", 100000, "100.00"),
  ]);

  await insertRows(client, "company_charges", [{
    id: fxid("chg", 1), companyId: fxid("co", 2), chargeHolderId: null, chargeNumber: "C2019-000345",
    chargeType: "Fixed charge", description: "Fixed charge over warehouse lease (fixture)",
    chargeHolderName: "Lion Harbour Bank (fixture)", amountSecured: "500000.00", amountSecuredText: "SGD 500,000",
    currency: "SGD", registrationDate: "2020-02-03", dischargeDate: null, isFullyDischarged: false,
    sourceDocumentId: null, createdAt: NOW, updatedAt: NOW,
  }]);

  const links = [
    [1, 1, "Director", true, true], [1, 2, "Secretary", false, false], [1, 3, "Shareholder", false, false],
    [2, 4, "Managing director", true, true], [2, 5, "Director", false, false],
    [3, 3, "Director and shareholder", true, true], [4, 6, "Director", true, true],
    [5, 10, "Corporate shareholder", true, true], [6, 8, "Director", true, false],
    [7, 9, "Chief executive", true, true], [8, 4, "Liquidator", true, false],
  ] as const;
  await insertRows(client, "company_contacts", links.map(([co, ct, rel, primary, poc], i) => ({
    id: fxid("cc", i + 1), companyId: fxid("co", co), contactId: fxid("ct", ct), relationship: rel,
    isPrimary: primary, isPoc: poc, createdAt: NOW, deletedAt: null,
  })));

  const assignments: [number, number[]][] = [[1, [1, 2, 3]], [2, [4, 5, 6]], [3, [7, 8]]];
  const uca: Row[] = [];
  for (const [user, companies] of assignments) {
    for (const co of companies) {
      uca.push({ id: fxid("uca", uca.length + 1), userId: fxid("user", user), companyId: fxid("co", co), isPrimary: co === companies[0], createdAt: NOW, updatedAt: NOW });
    }
  }
  await insertRows(client, "user_company_assignments", uca);
}
