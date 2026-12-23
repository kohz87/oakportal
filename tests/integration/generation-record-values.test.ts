// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { FIELD_DATE_PATTERNS } from "@/lib/templates/field-look/date-patterns";
import { FIELD_CASES } from "@/lib/templates/field-look/field-look-types";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { loadTemplateData } from "@/server/generation/load-template-data";
import { loadCompanySummaries } from "@/server/generation/sources/load-company-summaries";
import { loadConfigureDetails } from "@/server/generation/sources/load-configure-details";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { countQueries } from "./helpers/count-queries";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRecordFixture } from "./helpers/make-record-fixture";
import { printedRecordValues } from "./helpers/printed-record-values";

// The PDF itself is not under test here; the document's text is.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const KEYS = PLACEHOLDER_CATALOGUE.map(({ key }) => key);
const COMPANY_KEYS = KEYS.filter((key) => key.startsWith("company."));
const workspaces: string[] = [];
const setup = async (label: string) => {
  const t = await makeRecordFixture(label);
  workspaces.push(t.ws.id);
  return t;
};
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const text = fc.constantFrom("ZZ Kopi & Co", "ZZ <Lane> \"Two\"", "ZZ O'Lane", "ZZ 咖啡");
const day = fc.date({ min: new Date("1990-01-01T00:00:00Z"), max: new Date("2025-12-31T00:00:00Z"), noInvalidDate: true }).map((date) => new Date(date.toISOString().slice(0, 10) + "T00:00:00Z"));
const maybe = <T,>(one: fc.Arbitrary<T>) => fc.option(one, { nil: null });
const style = fc.record({ title: fc.constantFrom("Field", "Field · UPPERCASE", "Field · Title Case", "Field · dd/MM/yyyy", "Field · do MMMM yyyy · UPPERCASE"), datePattern: fc.constantFrom(undefined, "d MMMM yyyy", "dd.MM.yy") });
const look = maybe(fc.record({ date: maybe(fc.constantFrom(...FIELD_DATE_PATTERNS)), letterCase: maybe(fc.constantFrom(...FIELD_CASES)), paragraphs: fc.constant(false) }));
const record = fc.record({
  name: text,
  entityType: maybe(fc.constantFrom("PRIVATE_LIMITED" as const, "SOLE_PROPRIETORSHIP" as const)),
  incorporationDate: maybe(day),
  lastAgmDate: maybe(day),
  paidUpCapitalCents: maybe(fc.integer({ min: 0, max: 900_000_000 }).map(BigInt)),
  issuedCapitalCents: maybe(fc.integer({ min: 0, max: 900_000_000 }).map(BigInt)),
  year: maybe(fc.constantFrom([31, 12], [30, 6], [29, 2])),
  primary: maybe(text),
  secondary: maybe(text),
  auditor: maybe(text),
  address: maybe(fc.record({ block: maybe(fc.constant("10")), level: maybe(fc.constant("05")), unit: maybe(fc.constant("12")), buildingName: maybe(text), streetName: text })),
});

describe("what the card shows is what the documents print", () => {
  it("for every field of the list, in an Oakportal and a Word template", async () => {
    const t = await setup("record-values");
    await fc.assert(
      fc.asyncProperty(record, fc.array(style, { minLength: COMPANY_KEYS.length, maxLength: COMPANY_KEYS.length }), fc.array(look, { minLength: KEYS.length, maxLength: KEYS.length }), async ({ year, primary, secondary, auditor, address, entityType, ...rest }, styles, looks) => {
        const oak = await t.oakportal(KEYS, undefined, looks);
        const word = await t.word(COMPANY_KEYS.map((tag, index) => ({ tag, ...styles[index] })));
        const company = await t.company(rest.name, { ...rest, ...(entityType ? { entityType } : {}), financialYearEndDay: year?.[0], financialYearEndMonth: year?.[1], primarySsicDescription: primary, secondarySsicDescription: secondary });
        if (address) await t.address(company.id, { ...address, fullAddress: address.streetName + "\nSingapore 048616" });
        if (auditor) await db.companyAuditor.create({ data: { workspaceId: t.ws.id, companyId: company.id, name: auditor } });
        const documents = [{ companyId: company.id, templateId: oak.id, keys: KEYS }, { companyId: company.id, templateId: word.id, keys: [] }];
        for (const [index, template] of [oak, word].entries()) {
          const keys = index === 0 ? KEYS : COMPANY_KEYS;
          const details = (await loadConfigureDetails(t.full, { templateIds: [template.id], companyIds: [company.id], documents: [documents[index]] }))[company.id]!;
          const started = await startGenerationBatch(t.full, { templateIds: [template.id], companyIds: [company.id], masterValues: {} });
          const made = await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[0]!.itemId });
          expect(made.message).toBe("");
          const printed = await printedRecordValues(t.full, started.items[0]!.documentId, keys);
          expect(Object.fromEntries(details.record.map(({ key, value }) => [key, value]))).toEqual(printed);
          expect([...details.missing].sort()).toEqual([...made.missing].sort());
          expect(Object.values(printed).filter(Boolean).length).toBeGreaterThan(1);
        }
      }),
      { numRuns: 12 },
    );
  }, 60_000);

  it("shows a Word field in the capitals and the date pattern it prints in, with the record's own text beside it", async () => {
    const t = await setup("record-styles");
    const company = await t.company("ZZ Kopi", { incorporationDate: new Date("2018-01-05T00:00:00Z") });
    const word = await t.word([{ tag: "company.name", title: "Name · UPPERCASE" }, { tag: "company.incorporationDate", datePattern: "dd/MM/yyyy" }]);
    const found = (await loadConfigureDetails(t.full, { templateIds: [word.id], companyIds: [company.id], documents: [{ companyId: company.id, templateId: word.id, keys: [] }] }))[company.id]!;
    expect(found.record).toEqual([
      { key: "company.name", value: "ZZ KOPI", plain: "ZZ Kopi", styles: [{ textCase: "upper", dateFormat: null }] },
      { key: "company.incorporationDate", value: "05/01/2018", plain: "5 Jan 2018", styles: [{ textCase: null, dateFormat: "dd/MM/yyyy" }] },
    ]);
  });

  it("counts a blank Word field as missing exactly when the document does: a condition of its own block may leave it out, one elsewhere may not", async () => {
    const t = await setup("record-conditions");
    const company = await t.company("ZZ Kopi", { entityType: "PRIVATE_LIMITED" });
    const auditor = { tag: "company.auditorName" };
    const has = { field: "company.auditorName", operator: "truthy" };
    const cases = [
      [[{ ...auditor, when: has }], []],
      [[{ ...auditor, when: has }, auditor], ["company.auditorName"]],
      [[{ tag: "company.name", when: has }, auditor], ["company.auditorName"]],
      [[{ ...auditor, when: { field: "company.entityType", operator: "equals", value: "PRIVATE_LIMITED" } }], ["company.auditorName"]],
      [[{ ...auditor, when: { field: "company.entityType", operator: "equals", value: "SOLE_PROPRIETORSHIP" } }], []],
    ] as const;
    for (const [fields, missing] of cases) {
      const word = await t.word(fields);
      const found = (await loadConfigureDetails(t.full, { templateIds: [word.id], companyIds: [company.id], documents: [{ companyId: company.id, templateId: word.id, keys: [] }] }))[company.id]!;
      const started = await startGenerationBatch(t.full, { templateIds: [word.id], companyIds: [company.id], masterValues: {} });
      const made = await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[0]!.itemId });
      expect([made.message, made.missing]).toEqual(["", missing]);
      expect(found.missing).toEqual(missing);
      expect(found.record.find(({ key }) => key === "company.auditorName")).toEqual({ key: "company.auditorName", value: null, ...(missing.length === 0 ? { leftOut: true } : {}) });
    }
  });

  it("says that a date is on record when only a Word template cannot print it, and what it is", async () => {
    const t = await setup("record-gap");
    const company = await t.company("ZZ Kopi", { lastAgmDate: new Date("2025-06-30T00:00:00Z") });
    const word = await t.word(["company.lastAgmDate"]);
    const found = (await loadConfigureDetails(t.full, { templateIds: [word.id], companyIds: [company.id], documents: [{ companyId: company.id, templateId: word.id, keys: [] }] }))[company.id]!;
    expect(found.record).toEqual([{ key: "company.lastAgmDate", value: null, plain: "30 Jun 2025", wordGap: true }]);
  });

  it("names the people of a list from the record, without a detail of theirs", async () => {
    const t = await setup("record-lists");
    const company = await t.company("ZZ UX TEST Kopi");
    await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: company.id, role: "DIRECTOR", name: "ZZ Tan", address: "9 ZZ Secret Road", idNumberPrefix: "S", idNumberLast4: "567D" } });
    await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: company.id, role: "DIRECTOR", name: "ZZ Former", isCurrent: false } });
    const oak = await t.oakportal(["company.name"]);
    const found = (await loadConfigureDetails(t.full, { templateIds: [oak.id], companyIds: [company.id], documents: [{ companyId: company.id, templateId: oak.id, keys: ["officers"] }] }))[company.id]!;
    expect(found.record).toEqual([{ key: "officers", value: null, names: ["ZZ Tan"] }]);
    expect(JSON.stringify(found)).not.toMatch(/567D|Secret/);
  });
});

describe("who sees what", () => {
  it("gives nothing of a contact, not even whether it is blank, to somebody who may not read contacts", async () => {
    const t = await setup("record-contacts");
    const company = await t.company("ZZ UX TEST Kopi");
    const contact = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName: "ZZ Hidden Person" } });
    await db.companyContact.create({ data: { workspaceId: t.ws.id, companyId: company.id, contactId: contact.id, relationship: "Primary", isPrimary: true } });
    const oak = await t.oakportal(["contact.name", "contact.email"]);
    const ask = async (ctx: typeof t.full) => (await loadConfigureDetails(ctx, { templateIds: [oak.id], companyIds: [company.id], documents: [{ companyId: company.id, templateId: oak.id, keys: ["contact.name", "contact.email"] }] }))[company.id]!;
    expect((await ask(t.full)).record).toEqual([{ key: "contact.name", value: "ZZ Hidden Person" }, { key: "contact.email", value: null }]);
    const hidden = await ask(t.plain);
    expect(hidden.record).toEqual([{ key: "contact.name", value: null, hidden: true }, { key: "contact.email", value: null, hidden: true }]);
    expect(hidden.missing).toEqual([]);
  });

  it("gives another workspace no summary, and refuses somebody who may not read companies", async () => {
    const [t, stranger] = [await setup("summary-own"), await setup("summary-stranger")];
    const company = await t.company("ZZ UX TEST Kopi", { financialYearEndDay: 31, financialYearEndMonth: 12 });
    await t.address(company.id);
    for (const [name, role] of [["ZZ Tan", "DIRECTOR"], ["ZZ Lim", "SECRETARY"]] as const) await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: company.id, role, name } });
    await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId: company.id, name: "ZZ Holder", shareholderType: "INDIVIDUAL", numberOfShares: 1 } });
    expect(await loadCompanySummaries(t.plain, { companyIds: [company.id] })).toEqual({
      [company.id]: { uen: company.uen, registeredAddress: "1 ZZ Road\nSingapore 048616", financialYearEnd: "31 Dec", directors: ["ZZ Tan"], secretaries: ["ZZ Lim"], shareholders: ["ZZ Holder"] },
    });
    expect(await loadCompanySummaries(stranger.full, { companyIds: [company.id] })).toEqual({});
    await expect(loadCompanySummaries({ ...t.plain, roleId: "zz-none" } as typeof t.plain, { companyIds: [company.id] })).rejects.toThrow();
  });
});

describe("a batch of 25 companies", () => {
  it("asks the database no more than the record check did before, but for a small constant", async () => {
    const t = await setup("record-queries");
    const companies = await Promise.all(Array.from({ length: 25 }, (_, index) => t.company("ZZ UX TEST " + index)));
    const [oak, word] = [await t.oakportal(COMPANY_KEYS), await t.word(COMPANY_KEYS)];
    const companyIds = companies.map(({ id }) => id);
    const documents = companyIds.flatMap((companyId) => [oak, word].map(({ id }) => ({ companyId, templateId: id, keys: COMPANY_KEYS })));
    // Before, each company's record was read once in full.
    const before = await countQueries(async () => {
      for (const id of companyIds) await loadTemplateData(t.full, id);
    });
    const ask = (templates: { id: string }[]) => countQueries(() => loadConfigureDetails(t.full, { templateIds: templates.map(({ id }) => id), companyIds, documents: documents.filter((one) => templates.some(({ id }) => id === one.templateId)) }));
    const [one, both] = [await ask([oak]), await ask([oak, word])];
    expect(before.queries).toBeGreaterThan(25);
    expect(Object.keys(both.result)).toHaveLength(25);
    expect(one.queries).toBeLessThanOrEqual(before.queries + 25);
    // A Word template adds the address in parts, the activities and the auditor.
    expect(both.queries).toBeLessThanOrEqual(before.queries * 1.5 + 25);
    const [few, many] = [await countQueries(() => loadCompanySummaries(t.full, { companyIds: companyIds.slice(0, 1) })), await countQueries(() => loadCompanySummaries(t.full, { companyIds }))];
    expect(many.queries).toBe(few.queries);
  }, 60_000);
});
