// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { FIELD_DATE_PATTERNS } from "@/lib/templates/field-look/date-patterns";
import { FIELD_CASES } from "@/lib/templates/field-look/field-look-types";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { loadCompanySummaries } from "@/server/generation/sources/load-company-summaries";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { countQueries } from "./helpers/count-queries";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRecordFixture } from "./helpers/make-record-fixture";
import { printedRecordValues } from "./helpers/printed-record-values";
import { shownValues } from "./helpers/shown-values";

// The PDF itself is not under test here; the document's text is.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const KEYS = PLACEHOLDER_CATALOGUE.map(({ key }) => key);
const COMPANY_KEYS = KEYS.filter((key) => key.startsWith("company."));
const workspaces: string[] = [];
const setup = async (label: string) => {
  const t = await makeRecordFixture(label);
  workspaces.push(t.ws.id);
  const open = async (template: { id: string }, companyId: string, ctx = t.full) => (await openSetupDocuments(ctx, { templateIds: [template.id], companyId, open: [template.id] })).documents[0]!;
  return { ...t, open };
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

describe("what the page shows is what the documents print", () => {
  it("for every field of the list, in an Oakportal and a Word template", async () => {
    const t = await setup("record-values");
    await fc.assert(
      fc.asyncProperty(record, fc.array(style, { minLength: COMPANY_KEYS.length, maxLength: COMPANY_KEYS.length }), fc.array(look, { minLength: KEYS.length, maxLength: KEYS.length }), async ({ year, primary, secondary, auditor, address, entityType, ...rest }, styles, looks) => {
        const oak = await t.oakportal(KEYS, undefined, looks);
        const word = await t.word(COMPANY_KEYS.map((tag, index) => ({ tag, ...styles[index] })));
        const company = await t.company(rest.name, { ...rest, ...(entityType ? { entityType } : {}), financialYearEndDay: year?.[0], financialYearEndMonth: year?.[1], primarySsicDescription: primary, secondarySsicDescription: secondary });
        if (address) await t.address(company.id, { ...address, fullAddress: address.streetName + "\nSingapore 048616" });
        if (auditor) await db.companyAuditor.create({ data: { workspaceId: t.ws.id, companyId: company.id, name: auditor } });
        for (const [index, template] of [oak, word].entries()) {
          const keys = index === 0 ? KEYS : COMPANY_KEYS;
          const { live } = await t.open(template, company.id);
          const started = await startGenerationBatch(t.full, { templateIds: [template.id], companyIds: [company.id], masterValues: {} });
          const made = await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[0]!.itemId });
          expect(made.message).toBe("");
          const printed = await printedRecordValues(t.full, started.items[0]!.documentId, keys);
          const shown = shownValues(live, keys);
          // The page of an Oakportal template is what is printed, looks and all. A Word file keeps its looks to itself: there the same boxes are blank.
          if (index === 0) {
            const { contentJson, liveState } = await db.generatedDocument.findUniqueOrThrow({ where: { id: started.items[0]!.documentId } });
            expect(renderLiveHtml(live)).toBe(renderLiveHtml({ doc: contentJson, state: liveState } as unknown as LiveDocument));
          }
          expect(keys.filter((key) => shown[key] === null)).toEqual(keys.filter((key) => printed[key] === null));
          expect(keys.filter((key) => shown[key] === null)).toEqual(expect.arrayContaining(made.missing));
          expect(Object.values(printed).filter(Boolean).length).toBeGreaterThan(1);
        }
      }),
      { numRuns: 12 },
    );
  }, 60_000);

  it("shows the value itself of a Word field that prints in capitals or a date pattern of its own", async () => {
    const t = await setup("record-styles");
    const company = await t.company("ZZ Kopi", { incorporationDate: new Date("2018-01-05T00:00:00Z") });
    const word = await t.word([{ tag: "company.name", title: "Name · UPPERCASE" }, { tag: "company.incorporationDate", datePattern: "dd/MM/yyyy" }]);
    expect(shownValues((await t.open(word, company.id)).live, ["company.name", "company.incorporationDate"])).toEqual({ "company.name": "ZZ Kopi", "company.incorporationDate": "5 Jan 2018" });
  });
});

describe("who sees what", () => {
  it("gives nothing of a contact, not even whether it is blank, to somebody who may not read contacts", async () => {
    const t = await setup("record-contacts");
    const company = await t.company("ZZ UX TEST Kopi");
    const contact = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName: "ZZ Hidden Person" } });
    await db.companyContact.create({ data: { workspaceId: t.ws.id, companyId: company.id, contactId: contact.id, relationship: "Primary", isPrimary: true } });
    const oak = await t.oakportal(["contact.name", "contact.email"]);
    const shown = async (ctx: typeof t.full) => shownValues((await t.open(oak, company.id, ctx)).live, ["contact.name", "contact.email"]);
    expect(await shown(t.full)).toEqual({ "contact.name": "ZZ Hidden Person", "contact.email": null });
    expect(await shown(t.plain)).toEqual({ "contact.name": HIDDEN_CONTACT_VALUE, "contact.email": HIDDEN_CONTACT_VALUE });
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
  it("asks the database as often for all their summaries as for one", async () => {
    const t = await setup("record-queries");
    const companyIds = (await Promise.all(Array.from({ length: 25 }, (_, index) => t.company("ZZ UX TEST " + index)))).map(({ id }) => id);
    // The first question of a test may ask who is asking.
    await loadCompanySummaries(t.full, { companyIds });
    const [few, many] = [await countQueries(() => loadCompanySummaries(t.full, { companyIds: companyIds.slice(0, 1) })), await countQueries(() => loadCompanySummaries(t.full, { companyIds }))];
    expect(many.queries).toBe(few.queries);
  }, 60_000);
});
