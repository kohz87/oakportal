// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Prisma, type OfficerRole, type PermissionAction } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { loadOakDocFill } from "@/server/generation/load-oak-doc-fill";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The PDF itself is not under test here; the document's text is.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// Made-up numbers only. None is a real person's.
const KOPI_ID = "S1234567D";
const OTHER_ID = "S9999999A";
const BASE: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"]];
const LINES = ["Nominee {{nominee.name}}, ID {{nominee.idNumber}}, of {{nominee.address}}.", "Fee {{nominee.fee}}.", "Directors' fees {{company.directorsFees}}.", "Bank {{bank}}."];
const PLACEHOLDERS = [
  { key: "nominee.name", label: "Nominee", valueType: "person", options: ["directors"] },
  { key: "nominee.idNumber" }, { key: "nominee.address" },
  { key: "nominee.fee", label: "Yearly fee", valueType: "fee", options: ["Nominee director service"] },
  { key: "company.directorsFees" }, { key: "bank" },
];

const workspaces: string[] = [];
let unique = 0;
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const staff = async (grants: [string, PermissionAction][]) => {
    const user = await makeUser({ name: "ZZ UX TEST Preparer" });
    const role = await makeRole(ws.id, grants);
    await makeMembership(user.id, ws.id, role.id);
    return personCtx(user.id, ws.id, role.id);
  };
  const full = await staff([...BASE, ["contacts", "READ"], ["billing", "READ"]]);
  const plain = await staff(BASE);
  const { variant } = await makeServiceCatalog(ws.id);
  const company = async (name: string) => {
    unique += 1;
    return db.company.create({ data: { workspaceId: ws.id, uen: "2018" + String(unique).padStart(5, "0") + "K", name, entityType: "PRIVATE_LIMITED", status: "LIVE" } });
  };
  const officer = (companyId: string, name: string, extra: { role?: OfficerRole; isCurrent?: boolean; cessationDate?: Date; address?: string; number?: string } = {}) => {
    const { number, ...rest } = extra;
    return db.companyOfficer.create({
      data: { workspaceId: ws.id, companyId, role: "DIRECTOR", name, ...rest, ...(number ? { idNumberEncrypted: encryptText(number), idNumberPrefix: number.slice(0, 1), idNumberLast4: number.slice(-4), idNumberHash: "zz-" + number, identificationType: "NRIC" as const } : {}) },
    });
  };
  const service = async (companyId: string, serviceName: string, cents: number, extra: { status?: "ACTIVE" | "PAUSED" | "ENDED"; endDate?: Date; line?: object } = {}) => {
    const { line, ...rest } = extra;
    const row = await db.clientService.create({ data: { workspaceId: ws.id, companyId, serviceVariantId: variant.id, familyName: "Corporate secretarial", serviceName, serviceCadence: "ANNUALLY", startDate: new Date("2024-01-01T00:00:00Z"), ...rest } });
    return db.clientServiceFeeLine.create({ data: { workspaceId: ws.id, clientServiceId: row.id, description: serviceName, amountCents: BigInt(cents), billingFrequency: "ANNUALLY", ...line } });
  };
  const template = await db.documentTemplate.create({
    data: {
      workspaceId: ws.id, name: "ZZ UX TEST Nominee", content: LINES.map((line) => "<p>" + line + "</p>").join(""), createdById: full.userId!, placeholders: PLACEHOLDERS,
      contentJson: { type: "doc", content: LINES.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) },
    },
  });
  const open = (ctx: typeof full, companyId: string, more: object = {}, templateId = template.id) => openSetupDocuments(ctx, { templateIds: [templateId], companyId, open: [templateId], ...more });
  return { ws, full, plain, company, officer, service, template, open };
}

describe("what a company offers", () => {
  it("lists only its own current people and active fees, and keeps two of one name apart", async () => {
    const t = await setup("answers-list");
    const [kopi, orchid] = [await t.company("ZZ UX TEST Kopi"), await t.company("ZZ UX TEST Orchid")];
    const day = 86_400_000;
    await t.officer(kopi.id, "ZZ Former Director", { isCurrent: false, cessationDate: new Date("2024-01-01T00:00:00Z") });
    await t.officer(kopi.id, "ZZ Left Yesterday", { cessationDate: new Date(Date.now() - 2 * day) });
    await t.officer(kopi.id, "ZZ Tan", { address: "1 ZZ Road" });
    await t.officer(kopi.id, "ZZ Tan", { address: "2 ZZ Road" });
    await t.officer(kopi.id, "ZZ Nominee", { role: "NOMINEE_DIRECTOR", address: "3 ZZ Road" });
    await t.officer(orchid.id, "ZZ Orchid Director");
    await t.service(kopi.id, "Nominee director service", 240000);
    await t.service(kopi.id, "ZZ Ended service", 11100, { status: "ENDED", endDate: new Date("2024-06-30T00:00:00Z") });
    await t.service(kopi.id, "ZZ Lapsed service", 22200, { endDate: new Date(Date.now() - 2 * day) });
    await t.service(kopi.id, "ZZ Removed fee", 33300, { line: { deletedAt: new Date() } });
    await t.service(kopi.id, "ZZ Payroll", 0, { line: { tieredPricing: { mode: "GRADUATED", tiers: [] } } });
    await t.service(orchid.id, "ZZ Orchid service", 44400);

    const [source, second] = [(await t.open(t.full, kopi.id)).source, (await t.open(t.full, orchid.id)).source];
    expect(source!.people.map((person) => [person.name, person.detail])).toEqual([["ZZ Nominee", ""], ["ZZ Tan", expect.stringContaining("ZZ Road")], ["ZZ Tan", expect.stringContaining("ZZ Road")]]);
    expect(new Set(source!.people.map((person) => person.key)).size).toBe(3);
    expect(source!.people.every((person) => person.headings.join() === "directors")).toBe(true);
    expect(source!.fees!.map((fee) => [fee.label, fee.fixed])).toEqual([["Nominee director service, S$2,400 a year", true], ["ZZ Payroll, priced by quantity", false]]);
    expect(second!.people.map((person) => person.name)).toEqual(["ZZ Orchid Director"]);
    expect(second!.fees!.map((fee) => fee.service)).toEqual(["ZZ Orchid service"]);
  });

  it("gives another workspace nothing, and someone who may not see fees no amounts at all", async () => {
    const [t, stranger] = [await setup("answers-own"), await setup("answers-stranger")];
    const company = await t.company("ZZ UX TEST Kopi");
    await t.officer(company.id, "ZZ Tan");
    await t.service(company.id, "Nominee director service", 240000);
    await expect(stranger.open(stranger.full, company.id)).rejects.toThrow();
    const { source } = await t.open(t.plain, company.id);
    expect(source!.fees).toBeNull();
    expect(JSON.stringify(source)).not.toMatch(/2,?400|Nominee director service/);
  });
});

describe("what the page tells before anything is made", () => {
  it("names what the record lacks and the picked person's details, masked, and the same blanks as the document then has", async () => {
    const t = await setup("answers-details");
    const kopi = await t.company("ZZ UX TEST Kopi");
    const tan = await t.officer(kopi.id, "ZZ Tan", { number: KOPI_ID });
    const answers = { [kopi.id]: { "nominee.name": { person: "officer:" + tan.id }, "nominee.fee": { text: "1500" } } };
    const more = { companyAnswers: answers, masterValues: { bank: "ZZ" } };
    const found = await t.open(t.full, kopi.id, more);
    const { fields } = found.documents[0]!.live.state;
    expect([fields["company.directorsFees"]!.value, fields["nominee.idNumber"]!.value, fields["nominee.address"]!.value]).toEqual(["", expect.stringMatching(/•.*567D$/), ""]);
    expect(JSON.stringify(found)).not.toContain(KOPI_ID);
    const started = await startGenerationBatch(t.full, { templateIds: [t.template.id], companyIds: [kopi.id], masterValues: { bank: "ZZ" }, companyAnswers: answers });
    const made = await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    expect([...made.missing].sort()).toEqual(["company.directorsFees", "nominee.address"]);
    expect(Object.keys(fields).filter((key) => fields[key]!.value === "").sort()).toEqual([...made.missing].sort());
    // Without the permission nothing is told about them, not even which is blank.
    const plain = (await t.open(t.plain, kopi.id, { companyAnswers: { [kopi.id]: { "nominee.name": answers[kopi.id]!["nominee.name"] } } })).documents[0]!.live.state.fields;
    expect([plain["nominee.idNumber"]!.value, plain["nominee.address"]!.value]).toEqual([HIDDEN_CONTACT_VALUE, HIDDEN_CONTACT_VALUE]);
  });

  it("another workspace's company, template or person gives nothing", async () => {
    const [t, stranger] = [await setup("details-own"), await setup("details-stranger")];
    const [kopi, own] = [await t.company("ZZ UX TEST Kopi"), await stranger.company("ZZ UX TEST Own")];
    const tan = await t.officer(kopi.id, "ZZ Tan", { number: KOPI_ID });
    await expect(stranger.open(stranger.full, kopi.id)).rejects.toThrow("no longer available");
    await expect(stranger.open(stranger.full, own.id, {}, t.template.id)).rejects.toThrow();
    const { documents, problems, source } = await stranger.open(stranger.full, own.id, { companyAnswers: { [own.id]: { "nominee.name": { person: "officer:" + tan.id } } } });
    expect([documents[0]!.live.state.fields["nominee.name"]!.value, source!.people]).toEqual(["", []]);
    expect(problems).toMatchObject([{ key: "nominee.name", gone: true }]);
    expect(JSON.stringify([documents, problems])).not.toMatch(/ZZ Tan|567D/);
  });
});

describe("a batch with each company's own answers", () => {
  it("prints each company's own person, fee and directors' fees, and stores ID numbers masked", async () => {
    const t = await setup("answers-batch");
    const [kopi, orchid] = [await t.company("ZZ UX TEST Kopi"), await t.company("ZZ UX TEST Orchid")];
    const tan = await t.officer(kopi.id, "ZZ Tan", { number: KOPI_ID, address: "1 ZZ Road" });
    await t.officer(kopi.id, "ZZ Unpicked", { number: OTHER_ID });
    const fee = await t.service(kopi.id, "Nominee director service", 240000);
    await db.company.updateMany({ where: { workspaceId: t.ws.id }, data: { financialYearEndDay: 31, financialYearEndMonth: 12 } });
    const lastYear = new Date(Date.now() + 8 * 3600_000).getUTCFullYear() - 1;
    const fees = (companyId: string, year: number, cents: number) => db.companyDirectorFee.create({ data: { workspaceId: t.ws.id, companyId, financialYearEnd: new Date(year + "-12-31T00:00:00Z"), amountCents: BigInt(cents), currency: "SGD" } });
    await fees(kopi.id, lastYear, 5000000);
    await fees(orchid.id, lastYear - 1, 7000000);

    const started = await startGenerationBatch(t.full, {
      templateIds: [t.template.id],
      companyIds: [kopi.id, orchid.id],
      masterValues: { bank: "ZZ Bank" },
      companyAnswers: {
        [kopi.id]: { "nominee.name": { person: "officer:" + tan.id }, "nominee.fee": { fee: fee.id } },
        [orchid.id]: { "nominee.name": { text: "ZZ Typed Person", details: { "nominee.address": "9 ZZ Quay" } }, "nominee.fee": { text: "1500" } },
      },
    });
    // The fee's amount is the one shown when the batch started.
    await db.clientServiceFeeLine.update({ where: { id: fee.id }, data: { amountCents: BigInt(999900) } });
    const content: Record<string, string> = {};
    const missing: Record<string, string[]> = {};
    for (const item of started.items) {
      const result = await generateBatchItem(t.full, { batchId: started.batchId, itemId: item.itemId });
      expect(result.status).toBe("GENERATED");
      missing[item.companyId] = result.missing;
      content[item.companyId] = (await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } })).content;
    }
    expect(content[kopi.id]).toContain("Nominee ZZ Tan, ID " + KOPI_ID + ", of 1 ZZ Road.");
    expect(content[kopi.id]).toContain("Fee S$2,400.00.");
    expect(content[kopi.id]).toMatch(/fees S\$50,000\.00\./);
    expect(content[orchid.id]).toContain("Nominee ZZ Typed Person, ID ");
    expect(content[orchid.id]).toContain("of 9 ZZ Quay.");
    expect(content[orchid.id]).toContain("Fee S$1,500.00.");
    // The older year's total is never used for the latest one.
    expect(content[orchid.id]).not.toContain("70,000");
    for (const text of Object.values(content)) expect(text).toContain("Bank ZZ Bank.");
    expect(missing).toEqual({ [kopi.id]: [], [orchid.id]: ["nominee.idNumber", "company.directorsFees"] });

    // One entry, for the one number printed; the other director's was never read.
    const audit = await db.auditLog.findMany({ where: { workspaceId: t.ws.id, action: "GENERATION_ID_NUMBERS_INCLUDED" } });
    expect(audit.map((entry) => entry.after)).toEqual([{ fields: ["nominee.idNumber"], count: 1 }]);
    const [items, documents, all] = await Promise.all([
      db.documentGenerationBatchItem.findMany({ where: { workspaceId: t.ws.id } }),
      db.generatedDocument.findMany({ where: { workspaceId: t.ws.id }, select: { placeholderData: true } }),
      db.auditLog.findMany({ where: { workspaceId: t.ws.id }, select: { summary: true, before: true, after: true } }),
    ]);
    const stored = JSON.stringify([items, documents, all]);
    expect(stored).not.toContain(KOPI_ID);
    expect(Object.values(content).join()).not.toContain(OTHER_ID);
  });

  it("takes the directors' fees of the year the document is about, or leaves a marked blank", async () => {
    const t = await setup("answers-year");
    const company = await t.company("ZZ UX TEST Kopi");
    await db.company.update({ where: { id: company.id }, data: { financialYearEndDay: 31, financialYearEndMonth: 12 } });
    const lastYear = new Date(Date.now() + 8 * 3600_000).getUTCFullYear() - 1;
    for (const [year, cents] of [[lastYear, 100000], [2019, 200000]] as const) {
      await db.companyDirectorFee.create({ data: { workspaceId: t.ws.id, companyId: company.id, financialYearEnd: new Date(year + "-12-31T00:00:00Z"), amountCents: BigInt(cents), currency: "USD" } });
    }
    const line = "Year {{year_end}}: {{company.directorsFees}}.";
    const template = await db.documentTemplate.create({
      data: { workspaceId: t.ws.id, name: "ZZ UX TEST Year", content: "<p>" + line + "</p>", createdById: t.full.userId!, placeholders: [{ key: "year_end", label: "Financial year end", valueType: "date" }, { key: "company.directorsFees" }], contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: line }] }] } },
    });
    for (const [typed, amount] of [["2019-12-31", "USD 2,000.00"], ["2020-12-31", null], ["", null]] as const) {
      const started = await startGenerationBatch(t.full, { templateIds: [template.id], companyIds: [company.id], masterValues: { year_end: typed } });
      const result = await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[0]!.itemId });
      const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: started.items[0]!.documentId } });
      if (amount) expect(content).toContain(amount);
      else {
        expect(content).not.toContain("USD");
        expect(result.missing).toContain("company.directorsFees");
      }
    }
  });

  it("refuses what is not that company's, and what the person may not see", async () => {
    const [t, stranger] = [await setup("answers-refuse"), await setup("answers-refuse-other")];
    const [kopi, orchid] = [await t.company("ZZ UX TEST Kopi"), await t.company("ZZ UX TEST Orchid")];
    const theirs = await t.officer(orchid.id, "ZZ Orchid Director");
    const former = await t.officer(kopi.id, "ZZ Former", { isCurrent: false });
    const secretary = await t.officer(kopi.id, "ZZ Secretary", { role: "SECRETARY" });
    const fee = await t.service(kopi.id, "Nominee director service", 240000);
    const orchidFee = await t.service(orchid.id, "Nominee director service", 240000);
    const contact = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName: "ZZ Contact" } });
    const firm = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "CORPORATE", fullName: "ZZ Firm Ltd" } });
    const outsider = await db.contact.create({ data: { workspaceId: stranger.ws.id, contactType: "INDIVIDUAL", fullName: "ZZ Outsider" } });
    const start = (ctx: typeof t.full, answers: object, companyId = kopi.id) => startGenerationBatch(ctx, { templateIds: [t.template.id], companyIds: [kopi.id], masterValues: {}, companyAnswers: { [companyId]: answers } });
    for (const key of ["officer:" + theirs.id, "officer:" + former.id, "officer:" + secretary.id]) {
      await expect(start(t.full, { "nominee.name": { person: key } })).rejects.toThrow("is no longer one of the people ZZ UX TEST Kopi lists");
    }
    await expect(start(t.full, { "nominee.name": { person: "contact:" + outsider.id } })).rejects.toThrow("the chosen contact is no longer available");
    // The company's own former officer is named; nobody from elsewhere is.
    await expect(start(t.full, { "nominee.name": { person: "officer:" + former.id, origin: "listed" } })).rejects.toThrow("Nominee: ZZ Former is no longer");
    await expect(start(t.full, { "nominee.name": { person: "contact:" + firm.id } })).rejects.toThrow("not a company");
    await expect(start(t.full, { "nominee.fee": { fee: orchidFee.id } })).rejects.toThrow("no longer available");
    await expect(start(t.full, { bank: { text: "ZZ" } })).rejects.toThrow("not for a question");
    await expect(start(t.full, {}, orchid.id)).rejects.toThrow("not in this batch");
    await expect(start(t.plain, { "nominee.fee": { fee: fee.id } })).rejects.toThrow("permission");
    await expect(start(t.plain, { "nominee.name": { person: "contact:" + contact.id } })).rejects.toThrow("permission");
    expect(await db.documentGenerationBatch.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    await expect(start(t.full, { "nominee.name": { person: "contact:" + contact.id } })).resolves.toBeTruthy();
  });

  it("fills a Word template's own field from the pick, and leaves its person pickers as they were", async () => {
    const t = await setup("answers-word");
    const company = await t.company("ZZ UX TEST Kopi");
    const tan = await t.officer(company.id, "ZZ Tan");
    const base = { companyId: company.id, documentId: "zz", master: { "custom.signatory": "typed" }, askedTags: ["custom.signatory"], tags: ["custom.signatory", "selectedDirector.name"], picks: { selectedDirector: ["officer:" + tan.id] } };
    const answers = { values: { "custom.signatory": "ZZ Picked" }, dates: {}, idKeys: {}, typedIds: {}, record: { values: {}, dates: {} } };
    const [before, after] = [await loadOakDocFill(t.full, base), await loadOakDocFill(t.full, { ...base, answers })];
    expect(before.values).toMatchObject({ "custom.signatory": "typed", "selectedDirector.name": "ZZ Tan" });
    expect({ ...after.values, "custom.signatory": "typed" }).toEqual(before.values);
    expect(after.values["custom.signatory"]).toBe("ZZ Picked");
  });

  // Regression: a director linked to a contact stayed usable after resigning, because the key is the contact's.
  it("refuses a listed person who has left, at the start and when made again, and keeps one found with Someone else", async () => {
    const t = await setup("answers-origin");
    // Only stored HTML: such a draft can be made again. One with live text is not (live-documents-join.test.ts).
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: Prisma.DbNull } });
    const kopi = await t.company("ZZ UX TEST Kopi");
    const contact = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName: "ZZ Linked" } });
    const post = await t.officer(kopi.id, "ZZ Linked");
    await db.companyOfficer.update({ where: { id: post.id }, data: { contactId: contact.id } });
    const key = "contact:" + contact.id;
    const start = (origin?: string) => startGenerationBatch(t.full, { templateIds: [t.template.id], companyIds: [kopi.id], masterValues: {}, companyAnswers: { [kopi.id]: { "nominee.name": { person: key, ...(origin ? { origin } : {}) } } } });
    const make = (batch: Awaited<ReturnType<typeof start>>) => generateBatchItem(t.full, { batchId: batch.batchId, itemId: batch.items[0]!.itemId });
    const forget = async (batch: Awaited<ReturnType<typeof start>>) => {
      const item = await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: batch.items[0]!.itemId } });
      const old = JSON.parse(JSON.stringify(item.configuration).replace(/"origin":"(listed|other)",|,"origin":"(listed|other)"/g, ""));
      await db.documentGenerationBatchItem.update({ where: { id: item.id }, data: { configuration: old } });
    };
    // The resignation is recorded only after the documents were made, with an earlier date.
    const [listed, older] = [await start("listed"), await start("listed")];
    await forget(older);
    for (const batch of [listed, older]) expect((await make(batch)).status).toBe("GENERATED");
    await db.companyOfficer.update({ where: { id: post.id }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 20 * 86_400_000) } });
    for (const batch of [listed, older]) {
      const { documentId } = batch.items[0]!;
      const before = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
      const files = await db.storedFile.count({ where: { workspaceId: t.ws.id } });
      expect(await make(batch)).toMatchObject({ status: "FAILED", message: "Nominee: ZZ Linked is no longer one of the people ZZ UX TEST Kopi lists for this question. On Generate documents, choose somebody else, or find ZZ Linked again with Someone else." });
      expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content).toBe(before.content);
      expect(await db.storedFile.count({ where: { workspaceId: t.ws.id } })).toBe(files);
    }
    await expect(start("listed")).rejects.toThrow("ZZ Linked is no longer one of the people");
    // Found on purpose with Someone else, before and after origins were kept: still fine.
    const [other, olderOther] = [await start("other"), await start("other")];
    await forget(olderOther);
    for (const batch of [other, olderOther]) expect((await make(batch)).status).toBe("GENERATED");
  });

  it("prints a typed ID number in full and stores it masked with the document's values", async () => {
    const t = await setup("answers-typed-id");
    const kopi = await t.company("ZZ UX TEST Kopi");
    const started = await startGenerationBatch(t.full, { templateIds: [t.template.id], companyIds: [kopi.id], masterValues: {}, companyAnswers: { [kopi.id]: { "nominee.name": { text: "ZZ Typed", details: { "nominee.idNumber": KOPI_ID } } } } });
    await generateBatchItem(t.full, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    const document = await db.generatedDocument.findUniqueOrThrow({ where: { id: started.items[0]!.documentId } });
    expect(document.content).toContain("Nominee ZZ Typed, ID " + KOPI_ID);
    expect(JSON.stringify(document.placeholderData)).not.toContain(KOPI_ID);
    expect(JSON.stringify(document.placeholderData)).toContain("ZZ Typed");
  });

  it("shows no contact's e-mail, address or ID number to somebody who may not read contacts", async () => {
    const t = await setup("answers-hidden");
    const kopi = await t.company("ZZ UX TEST Kopi");
    for (const [email, address] of [["one@example.com", "1 ZZ Quay"], ["two@example.com", "2 ZZ Quay"]]) {
      const contact = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName: "ZZ Same", fullAddress: address } });
      await db.contactDetail.create({ data: { workspaceId: t.ws.id, contactId: contact.id, detailType: "EMAIL", value: email!, isPrimary: true } });
      const post = await t.officer(kopi.id, "ZZ Same");
      await db.companyOfficer.update({ where: { id: post.id }, data: { contactId: contact.id } });
    }
    const people = async (ctx: typeof t.full) => (await t.open(ctx, kopi.id)).source!.people;
    expect(await people(t.plain)).toHaveLength(2);
    expect(JSON.stringify(await people(t.plain))).not.toMatch(/example\.com|ZZ Quay/);
    expect(JSON.stringify(await people(t.full))).toMatch(/example\.com|ZZ Quay/);
  });
});
