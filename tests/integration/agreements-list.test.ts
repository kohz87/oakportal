import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { addMonthsToDayKey } from "@/server/billing/schedule/add-months";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { PermissionError } from "@/lib/errors";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { countAgreements } from "@/server/agreements/count-agreements";
import { listAgreements } from "@/server/agreements/list-agreements";
import { createCompany } from "@/server/companies/create-company";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const GRANTS: [string, PermissionAction][] = [
  ["billing", "CREATE"], ["billing", "READ"], ["billing", "UPDATE"],
  ["services", "CREATE"], ["services", "READ"], ["services", "UPDATE"],
  ["catalog", "READ"], ["companies", "CREATE"], ["companies", "READ"], ["templates", "READ"],
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"],
];

const created: string[] = [];
// More rows than one read of the list or its search once took.
const MANY = 500;

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const suffix = uniqueSuffix();
  const primary = await createCompany(ctx, { uen: "2026" + suffix.slice(0, 5).toLowerCase() + "K", name: "Kopi Lane Holdings Pte Ltd" });
  const officer = await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: primary.id, role: "DIRECTOR", name: "Mei Ling Tan", isCurrent: true } });
  const catalog = await makeServiceCatalog(ws.id);
  const partial = await db.templatePartial.create({
    data: { workspaceId: ws.id, name: "SOW_Test_" + suffix, content: "<p>Annual compliance.</p>", placeholders: [], category: "AGREEMENT", createdById: user.id },
  });
  await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: partial.id } });
  await db.serviceVariantFeeTemplate.create({
    data: { workspaceId: ws.id, variantId: catalog.variant.id, description: "Annual secretarial fee", defaultAmountCents: BigInt(220000), billingFrequency: "ANNUALLY" },
  });
  const template = (name: string, category: "CONTRACT" | "LETTER" | "RESOLUTION" | "OTHER") =>
    db.documentTemplate.create({
      data: {
        workspaceId: ws.id, name, content: "<p>Letter</p>", placeholders: [], category, createdById: user.id,
        contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Letter" }] }] },
      },
    });
  return { ws, ctx, primary, officer, catalog, template };
}

describe("Money > Agreements list", () => {
  it("lists every agreement with its company, status, dates and services, and searches by company or letter", async () => {
    const t = await setup("agreements-list");
    const letter = await t.template("Master Services Agreement", "CONTRACT");
    await createAgreementDraft(t.ctx, {
      primaryCompanyId: t.primary.id, relatedCompanyIds: [], templateId: letter.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12,
      representativeOfficerIds: [t.officer.id], signerOfficerIds: [t.officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    const rows = await listAgreements(t.ctx);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ companyName: "Kopi Lane Holdings Pte Ltd", status: "DRAFT", agreementDate: "2026-11-25", termMonths: 12, renewalDate: null, itemCount: 1 });
    expect(await listAgreements(t.ctx, { q: "kopi" })).toHaveLength(1);
    expect(await listAgreements(t.ctx, { q: "zzz-nothing" })).toHaveLength(0);
  });

  it("is read-only for people without billing access and never shows another workspace's agreements", async () => {
    const t = await setup("agreements-list-perm");
    const other = await setup("agreements-list-other");
    const letter = await other.template("Engagement letter", "LETTER");
    await createAgreementDraft(other.ctx, {
      primaryCompanyId: other.primary.id, relatedCompanyIds: [], templateId: letter.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12,
      representativeOfficerIds: [other.officer.id], signerOfficerIds: [other.officer.id],
      items: [{ serviceVariantId: other.catalog.variant.id, entityCompanyIds: [other.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    expect(await listAgreements(t.ctx)).toEqual([]);
    const blindRole = await makeRole(t.ws.id, [["companies", "READ"]]);
    const blindUser = await makeUser({ name: "Aiden Lim" });
    await makeMembership(blindUser.id, t.ws.id, blindRole.id);
    await expect(listAgreements(personCtx(blindUser.id, t.ws.id, blindRole.id))).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("Money > Agreements list dates and company", () => {
  type Setup = Awaited<ReturnType<typeof setup>>;
  const draftInput = (t: Setup, templateId: string, effectiveDate: string | null = null) => ({
    primaryCompanyId: t.primary.id, relatedCompanyIds: [] as string[], templateId, agreementDate: "2026-11-25", effectiveDate, termMonths: 12,
    representativeOfficerIds: [t.officer.id], signerOfficerIds: [t.officer.id],
    items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
  });

  it("falls back to the activation day and shows a renewal only while effective", async () => {
    const t = await setup("agreements-list-dates");
    const letter = await t.template("Engagement letter", "LETTER");
    const { agreementId } = await createAgreementDraft(t.ctx, draftInput(t, letter.id, "2027-01-05"));
    const row = async () => (await listAgreements(t.ctx))[0];
    expect(await row()).toMatchObject({ effectiveDate: "2027-01-05", renewalDate: null, activatedAt: null });

    // 16:30 UTC is already the next day in Singapore.
    await db.serviceAgreement.update({ where: { id: agreementId }, data: { status: "EFFECTIVE", effectiveDate: null, activatedAt: new Date("2026-11-17T16:30:00.000Z") } });
    expect(await row()).toMatchObject({ effectiveDate: "2026-11-18", renewalDate: "2027-11-18", activatedAt: "2026-11-17T16:30:00.000Z" });

    await db.serviceAgreement.update({ where: { id: agreementId }, data: { status: "CANCELLED" } });
    expect(await row()).toMatchObject({ effectiveDate: "2026-11-18", renewalDate: null });
  });

  it("narrows to the picked company, as primary or covered, together with the search", async () => {
    const t = await setup("agreements-list-company");
    const letter = await t.template("Engagement letter", "LETTER");
    const harbour = await createCompany(t.ctx, { uen: "2027" + uniqueSuffix().slice(0, 5).toLowerCase() + "K", name: "Harbourline Logistics Pte Ltd" });
    const officer = await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: harbour.id, role: "DIRECTOR", name: "Aiden Lim", isCurrent: true } });
    const covering = await createAgreementDraft(t.ctx, { ...draftInput(t, letter.id), relatedCompanyIds: [harbour.id] });
    const harbourOwn = await createAgreementDraft(t.ctx, {
      ...draftInput(t, letter.id),
      primaryCompanyId: harbour.id, representativeOfficerIds: [officer.id], signerOfficerIds: [officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [harbour.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    const kopiOnly = await createAgreementDraft(t.ctx, draftInput(t, letter.id));
    const ids = async (input: { q?: string; companyId?: string }) => (await listAgreements(t.ctx, input)).map((row) => row.id).sort();

    expect(await ids({ companyId: harbour.id })).toEqual([covering.agreementId, harbourOwn.agreementId].sort());
    expect(await ids({ companyId: t.primary.id })).toEqual([covering.agreementId, kopiOnly.agreementId].sort());
    expect(await ids({ companyId: harbour.id, q: "kopi" })).toEqual([covering.agreementId]);
    expect(await ids({})).toHaveLength(3);
  });
});

describe("Money > Agreements list filters", () => {
  const today = singaporeDayKey(new Date());
  // The effective day of a 12-month agreement that renews the given number of days from today.
  const startRenewingIn = (days: number) => addMonthsToDayKey(shiftDayKey(today, days), -12);
  const asDate = (day: string) => new Date(day + "T00:00:00.000Z");

  async function seed(label: string) {
    const t = await setup(label);
    const letter = await t.template("Engagement letter", "LETTER");
    const draft = async () =>
      (
        await createAgreementDraft(t.ctx, {
          primaryCompanyId: t.primary.id, relatedCompanyIds: [], templateId: letter.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12,
          representativeOfficerIds: [t.officer.id], signerOfficerIds: [t.officer.id],
          items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
        })
      ).agreementId;
    return { t, draft };
  }

  it("narrows by status and by renewing soon, together with the search and the company", async () => {
    const { t, draft } = await seed("agreements-list-filters");
    const set = (id: string, data: { status: "EFFECTIVE" | "CANCELLED"; effectiveDate?: Date | null; activatedAt?: Date | null }) =>
      db.serviceAgreement.update({ where: { id }, data });
    const unsent = await draft();
    const soon = await draft();
    const later = await draft();
    const terminated = await draft();
    const cancelledDraft = await draft();
    await set(soon, { status: "EFFECTIVE", effectiveDate: asDate(startRenewingIn(30)) });
    await set(later, { status: "EFFECTIVE", effectiveDate: asDate(startRenewingIn(300)) });
    await set(terminated, { status: "CANCELLED", effectiveDate: asDate(startRenewingIn(30)), activatedAt: new Date() });
    await set(cancelledDraft, { status: "CANCELLED" });
    const ids = async (input: Parameters<typeof listAgreements>[1]) => (await listAgreements(t.ctx, input)).map((row) => row.id).sort();

    expect(await ids({ status: "draft" })).toEqual([unsent]);
    expect(await ids({ status: "effective" })).toEqual([soon, later].sort());
    expect(await ids({ status: "terminated" })).toEqual([terminated]);
    expect(await ids({ status: "cancelled-draft" })).toEqual([cancelledDraft]);
    expect(await ids({ renewing: true })).toEqual([soon]);
    expect(await ids({ renewing: true, status: "draft" })).toEqual([]);
    expect(await ids({ renewing: true, q: "zzz-nothing" })).toEqual([]);
    expect(await ids({ renewing: true, companyId: t.primary.id })).toEqual([soon]);

    // With no effective date, the Singapore activation day counts: 16:30 UTC is already the next day there. On the window's edge,
    // the Singapore day renews today (soon) while the UTC day would have renewed yesterday. The clock is fixed so the edge is the same any day.
    await set(soon, { status: "EFFECTIVE", effectiveDate: null, activatedAt: new Date("2025-12-10T16:30:00.000Z") });
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-11T04:00:00.000Z") });
    try {
      expect(await ids({ renewing: true })).toEqual([soon]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("filters before the row cap, so an old match is still found", async () => {
    const { t, draft } = await seed("agreements-list-cap");
    const oldDraft = await draft();
    const oldRenewing = await draft();
    const createdAt = new Date("2020-01-01T00:00:00.000Z");
    await db.serviceAgreement.update({ where: { id: oldDraft }, data: { createdAt } });
    await db.serviceAgreement.update({ where: { id: oldRenewing }, data: { createdAt, status: "EFFECTIVE", effectiveDate: asDate(startRenewingIn(30)) } });
    const documents = await db.generatedDocument.createManyAndReturn({
      data: Array.from({ length: MANY }, (_, index) => ({ workspaceId: t.ws.id, title: "Letter " + index, content: "<p>x</p>", createdById: t.ctx.userId! })),
      select: { id: true },
    });
    await db.serviceAgreement.createMany({
      data: documents.map((document) => ({
        workspaceId: t.ws.id, status: "EFFECTIVE" as const, effectiveDate: asDate(startRenewingIn(300)), termMonths: 12, primaryCompanyId: t.primary.id,
        generatedDocumentId: document.id, agreementDate: asDate("2026-11-25"), authorizedRepresentativeSnapshots: [], signerContactIds: [],
      })),
    });

    expect((await listAgreements(t.ctx, { status: "draft" })).map((row) => row.id)).toEqual([oldDraft]);
    expect((await listAgreements(t.ctx, { renewing: true })).map((row) => row.id)).toEqual([oldRenewing]);
  });

  // Regression: the search read at most 500 matching documents' ids, so an agreement whose letter came after them was missed.
  it("finds an agreement by its letter's title however many other documents match", async () => {
    const { t, draft } = await seed("agreements-list-titles");
    // The other documents are made first, so the agreement's letter is the last a plain read of matching documents comes to.
    await db.generatedDocument.createMany({
      data: Array.from({ length: MANY + 100 }, (_, index) => ({ workspaceId: t.ws.id, title: "ZZ UX TEST needle " + index, content: "<p>x</p>", createdById: t.ctx.userId! })),
    });
    const id = await draft();
    const { generatedDocumentId } = await db.serviceAgreement.findUniqueOrThrow({ where: { id } });
    await db.generatedDocument.update({ where: { id: generatedDocumentId }, data: { title: "ZZ UX TEST needle letter" } });
    expect((await listAgreements(t.ctx, { q: "needle" })).map((row) => row.id)).toEqual([id]);
    expect(await countAgreements(t.ctx, { q: "needle" })).toBe(1);
  });
});

describe("Money > Agreements pages", () => {
  it("pages newest first and by column across every page, counts what the pages hold, and skips a deleted company's agreements", async () => {
    const t = await setup("agreements-list-pages");
    const letter = await t.template("Engagement letter", "LETTER");
    const gone = await createCompany(t.ctx, { uen: "202699777K", name: "ZZ UX TEST Gone Pte Ltd" });
    const goneOfficer = await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: gone.id, role: "DIRECTOR", name: "Mei Ling Tan", isCurrent: true } });
    const make = async (companyId: string, agreementDate: string, officerId = t.officer.id) =>
      (
        await createAgreementDraft(t.ctx, {
          primaryCompanyId: companyId, relatedCompanyIds: [], templateId: letter.id, agreementDate, effectiveDate: null, termMonths: 12,
          representativeOfficerIds: [officerId], signerOfficerIds: [officerId],
          items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [companyId], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
        })
      ).agreementId;
    const a = await make(t.primary.id, "2026-01-05");
    const b = await make(t.primary.id, "2026-03-05");
    const c = await make(t.primary.id, "2026-02-05");
    await make(gone.id, "2026-04-05", goneOfficer.id);
    await db.company.update({ where: { id: gone.id }, data: { deletedAt: new Date() } });

    expect(await countAgreements(t.ctx, {})).toBe(3);
    const ids = async (input: object) => (await listAgreements(t.ctx, { pageSize: 2, ...input })).map((row) => row.id);
    // The newest-first order is the order the agreements were made in; the deleted company's one is not on any page.
    const first = await ids({ page: 1 });
    const second = await ids({ page: 2 });
    expect([...first, ...second].sort()).toEqual([a, b, c].sort());
    expect(second).toHaveLength(1);
    // A column sort orders all three, then cuts: dated earliest first, whichever page they sit on.
    expect(await ids({ sort: { key: "agreementDate", dir: "asc" }, page: 1 })).toEqual([a, c]);
    expect(await ids({ sort: { key: "agreementDate", dir: "asc" }, page: 2 })).toEqual([b]);
  });
});

describe("New agreement template choices", () => {
  it("refuses a template that is not an engagement letter, however the form was sent", async () => {
    const t = await setup("agreements-wrong-template");
    const resolution = await t.template("Shareholder Resolution - Striking Off", "RESOLUTION");
    await expect(
      createAgreementDraft(t.ctx, {
        primaryCompanyId: t.primary.id, relatedCompanyIds: [], templateId: resolution.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12,
        representativeOfficerIds: [t.officer.id], signerOfficerIds: [t.officer.id],
        items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
      }),
    ).rejects.toMatchObject({ fieldErrors: { templateId: [expect.any(String)] } });
    expect(await listAgreements(t.ctx)).toEqual([]);
  });

  it("offers only engagement-letter templates and starts on the master services agreement", async () => {
    const t = await setup("agreements-templates");
    await t.template("Shareholder Resolution - Striking Off", "RESOLUTION");
    await t.template("Untitled template", "OTHER");
    await t.template("Engagement letter", "LETTER");
    const msa = await t.template("Master Services Agreement", "CONTRACT");
    const options = await listAgreementFormOptions(t.ctx, t.primary.id);
    expect(options.templates.map((item) => item.name).sort()).toEqual(["Engagement letter", "Master Services Agreement"]);
    expect(options.defaultTemplateId).toBe(msa.id);
  });
});
