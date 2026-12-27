// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { setField } from "@/lib/live-doc/set-field";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { loadOpenPoints } from "@/server/generation/load-open-points";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import pg from "pg";
import { activateAgreement } from "@/server/agreements/activate-agreement";
import { giveEffectiveDate } from "@/server/agreements/give-effective-date";
import { buildGeneratedZip, MAX_ZIP_PRINTED } from "@/server/generation/build-generated-zip";
import { loadLiveEditor } from "@/server/generation/live/load-live-editor";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

// The "PDF" is the page it is printed from.
vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async ({ html }: { html: string }) => ({ bytes: Buffer.from("%PDF-1.4 " + html), anchors: [] }) }));

const KEY = "agreement.effectiveDate";
const WORDS = "the date of signing";
// The days of the drafts here. The agreement's own date, 25 November 2026, is never one of them.
const DAYS: Record<string, string> = { "2026-12-01": "1 December 2026", "2027-01-05": "5 January 2027", "2026-02-28": "28 February 2026" };
const day = fc.constantFrom(...Object.keys(DAYS));
// The sentence of the paper, with "?" for a blank.
const said = (html: string) => /Effective on (.*?) \(the Effective Date\)/.exec(html.replace(/<span class="tpl-missing">.*?<\/span>/g, "?").replace(/<[^>]+>/g, ""))?.[1];
const printed = (given: string | null | undefined) => (!given ? "?" : (DAYS[given] ?? given));

let t: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeScopeFixture("effective-date");
  await t.written("ZZ Work");
  const look = [{ type: "fieldLook", attrs: { date: "d MMMM yyyy", letterCase: null, paragraphs: false } }];
  const text = (words: string, marks?: object[]) => ({ type: "text", text: words, ...(marks ? { marks } : {}) });
  const content = [
    { type: "oakSection", attrs: newSectionAttrs("zz-a", "ZZ Term", "required"), content: [{ type: "paragraph", content: [text("Dated {{agreement.agreementDate}}. Effective on "), text("{{" + KEY + "}}", look), text(" (the Effective Date).")] }] },
    { type: "oakSection", attrs: newSectionAttrs("zz-b", "ZZ Companies", "required"), content: [{ type: "oakAgreement", attrs: { prints: { part: "companies", lines: null } } }] },
  ];
  await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: { type: "doc", content } } });
}, 60_000);
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

const letterOf = async () => {
  const made = await t.drafted();
  const officer = await db.companyOfficer.findFirstOrThrow({ where: { companyId: t.company.id, isCurrent: true } });
  const setDay = (effectiveDate: string | null) =>
    updateAgreementDraft(t.ctx, {
      agreementId: made.agreementId, primaryCompanyId: t.company.id, relatedCompanyIds: [], templateId: t.template.id, agreementDate: "2026-11-25", effectiveDate, termMonths: 12, representativeOfficerIds: [officer.id], signerOfficerIds: [officer.id],
      items: [{ serviceVariantId: t.variant.id, entityCompanyIds: [t.company.id], startDate: "2026-12-01", endDate: null, fieldValues: { ya: "2026" }, feeLines: [{ companyId: t.company.id, description: "ZZ Fee", amountCents: 100, billingFrequency: "ANNUALLY" }] }],
    });
  return { ...made, setDay, make: () => generateEngagementLetter(t.ctx, { agreementId: made.agreementId }) };
};
// What the PDF and the Word file of a document say.
const files = async (documentId: string) => {
  const pdf = Buffer.from((await readGeneratedPdf(t.ctx, { documentId })).bytes).toString();
  const xml = await (await JSZip.loadAsync((await readGeneratedDocx(t.ctx, { documentId })).bytes)).file("word/document.xml")!.async("string");
  return [said(pdf), said(xml)];
};
// A document of a batch for an agreement, made.
const madeFor = async (agreementId: string, masterValues: Record<string, string> = {}) => {
  const own = { [t.company.id]: { [t.template.id]: { agreementId, masterValues } } };
  const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], fillDefaults: true, own });
  await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId });
  return items[0]!.documentId;
};
const short = (iso: string) => DAYS[iso]?.replace(/ (\w{3})\w*/, " $1") ?? iso;
const type = async (documentId: string, value: string) => {
  const { live, revision } = await getEditableDocument(t.ctx, { documentId });
  const state = setField(live!.state, { key: KEY, person: null }, { value: short(value), source: "person", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: t.userId });
  await saveLiveDocument(t.ctx, { documentId, revision, contentJson: live!.doc, liveState: state });
};

describe("the effective date on paper is always one that the agreement or a person gave (GH15)", () => {
  it("in an engagement letter, however its agreement is changed, it is typed over and the letter is made again", async () => {
    const step = fc.oneof(fc.record({ does: fc.constant("agreement" as const), value: fc.option(day, { nil: null }) }), fc.record({ does: fc.constant("typed" as const), value: fc.oneof(day, fc.constantFrom("", WORDS)) }));
    await fc.assert(
      fc.asyncProperty(fc.array(step, { minLength: 1, maxLength: 5 }), async (steps) => {
        const letter = await letterOf();
        await letter.make();
        expect(said((await letter.letter()).content)).toBe("?");
        let agreed: string | null = null;
        let typed = "";
        for (const { does, value } of steps) {
          if (does === "typed") {
            await type(letter.letterId, value);
            typed = value;
          } else {
            await letter.setDay(value);
            agreed = value;
          }
          const { missing } = await letter.make();
          // The words stand only while the agreement names no day.
          if (typed === WORDS && agreed) typed = "";
          const given = typed || agreed;
          expect(said((await letter.letter()).content)).toBe(printed(given));
          expect(missing).toEqual(given ? [] : [KEY]);
          const { live, repaired } = await getEditableDocument(t.ctx, { documentId: letter.letterId });
          expect(repaired).toBe(false);
          if (!given && typed === "" && live!.state.fields[KEY]!.source === "agreement") expect(live!.state.fields[KEY]!.sourceNote).toBe("on signing");
        }
      }),
      { numRuns: 10 },
    );
  }, 240_000);

  it("in a document of a batch: the preview and the paper, for a draft, an active agreement and one with a date", async () => {
    const agreement = fc.record({ effective: fc.option(day, { nil: null }), activated: fc.option(day, { nil: null }) });
    await fc.assert(
      fc.asyncProperty(agreement, fc.constantFrom("", WORDS, "2027-01-05"), agreement, async ({ effective, activated }, typed, later) => {
        const { id } = await t.agreement(t.template.id, []);
        await db.serviceAgreement.update({ where: { id }, data: { effectiveDate: effective ? new Date(effective) : null, activatedAt: activated ? new Date(activated + "T02:00:00Z") : null, status: activated ? "EFFECTIVE" : "DRAFT" } });
        const own = { [t.company.id]: { [t.template.id]: { agreementId: id, ...(typed ? { masterValues: { [KEY]: typed } } : {}) } } };
        const sayNow = (effective: string | null, activated: string | null) => printed((typed === WORDS && effective ? "" : typed) || effective || activated);
        const expected = sayNow(effective, activated);
        const { documents } = await openSetupDocuments(t.ctx, { templateIds: [t.template.id], companyId: t.company.id, open: [t.template.id], own });
        expect(said(renderLiveHtml(documents[0]!.live))).toBe(expected);
        const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], fillDefaults: true, own });
        expect(await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId })).toMatchObject({ status: "GENERATED", message: "" });
        const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: items[0]!.documentId } });
        expect(said(content)).toBe(expected);
        const documentId = items[0]!.documentId;
        expect((await getEditableDocument(t.ctx, { documentId })).repaired).toBe(false);
        // The agreement is given a date, loses it or is activated afterwards: the draft follows, says so, prints so in both files, and is not finalised unseen.
        await db.serviceAgreement.update({ where: { id }, data: { effectiveDate: later.effective ? new Date(later.effective) : null, activatedAt: later.activated ? new Date(later.activated + "T02:00:00Z") : null, status: later.activated ? "EFFECTIVE" : "DRAFT" } });
        const now = sayNow(later.effective, later.activated);
        const opened = await getEditableDocument(t.ctx, { documentId });
        expect([said(renderLiveHtml(opened.live!)), opened.repaired, opened.dateNotice !== null]).toEqual([now, now !== expected, now !== expected]);
        expect(await files(documentId)).toEqual([now, now === "?" ? "Agreement effective date" : now]);
        if (now !== expected) await expect(finaliseGeneratedDocument(t.ctx, { documentId })).rejects.toThrow();
      }),
      // Rare by chance: a question that is open, before the agreement is changed or since.
      { numRuns: 20, examples: [[{ effective: null, activated: null }, "", { effective: null, activated: null }], [{ effective: "2027-01-05", activated: null }, "", { effective: null, activated: null }], [{ effective: null, activated: "2026-12-01" }, "", { effective: null, activated: null }], [{ effective: null, activated: null }, "", { effective: null, activated: "2026-12-01" }], [{ effective: "2027-01-05", activated: null }, WORDS, { effective: null, activated: null }]] },
    );
  }, 240_000);
});

describe("a document from before, with the agreement's own date as its effective date", () => {
  const older = async () => {
    const letter = await letterOf();
    await letter.make();
    const row = await letter.letter();
    const state = JSON.parse(JSON.stringify(row.liveState)) as { fields: Record<string, { value: string; sourceNote: string | null }> };
    Object.assign(state.fields[KEY]!, { value: "25 Nov 2026", sourceNote: null });
    const content = row.content.replace(/on <span class="tpl-missing">[^<]*<\/span> \(/, "on 25 November 2026 (");
    expect(said(content)).toBe("25 November 2026");
    await db.generatedDocument.update({ where: { id: row.id }, data: { content, liveState: state as unknown as Prisma.InputJsonValue } });
    return letter;
  };

  it("asks again when the draft is opened, is not finalised before somebody answered, and then prints the answer", async () => {
    const { letterId, letter } = await older();
    const opened = await getEditableDocument(t.ctx, { documentId: letterId });
    expect(opened.repaired).toBe(true);
    expect(opened.live!.state.fields[KEY]).toMatchObject({ value: "", source: "agreement", sourceNote: "on signing" });
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: letterId })).rejects.toThrow("This draft printed 25 Nov 2026 as the effective date, which its agreement does not give.");
    await type(letterId, WORDS);
    expect(said((await letter()).content)).toBe(WORDS);
    await finaliseGeneratedDocument(t.ctx, { documentId: letterId });
    expect(await letter()).toMatchObject({ status: "FINALIZED" });
  }, 60_000);

  // S3: a download was made from the page as it was stored, with the date nobody gave.
  it("downloads as it opens, in both files, keeps neither, and as it is stored once it is saved", async () => {
    const { letterId, letter } = await older();
    const before = await letter();
    const [pdf, word] = await files(letterId);
    expect([pdf, word?.includes("2026")]).toEqual(["?", false]);
    expect(await letter()).toMatchObject({ docxFileId: before.docxFileId, pdfFileId: before.pdfFileId, revision: before.revision });
    await type(letterId, "2027-01-05");
    expect(await files(letterId)).toEqual(["5 January 2027", "5 January 2027"]);
  }, 60_000);

  it("is asked about once for all the documents of a list: the questions to the database do not grow with it", async () => {
    const letters: string[] = [];
    for (let i = 0; i < 4; i += 1) letters.push((await older()).letterId);
    const count = vi.spyOn(pg.Client.prototype, "query");
    const asked = async (ids: string[]) => {
      count.mockClear();
      const open = await loadOpenPoints(t.ctx, ids);
      for (const id of ids) expect(open.get(id)!.stops?.join()).toContain("which its agreement does not give");
      return count.mock.calls.length;
    };
    const one = await asked(letters.slice(0, 1));
    expect(await asked(letters)).toBe(one);
    count.mockRestore();
  }, 60_000);

  it("keeps the date somebody typed for it, though it is the same", async () => {
    const { letterId } = await older();
    await type(letterId, "25 Nov 2026");
    expect(await getEditableDocument(t.ctx, { documentId: letterId })).toMatchObject({ repaired: false, live: { state: { fields: { [KEY]: { value: "25 Nov 2026", source: "person" } } } } });
  }, 60_000);

  it("keeps its paper when it is finalised", async () => {
    const { letterId, letter } = await older();
    await db.generatedDocument.update({ where: { id: letterId }, data: { status: "FINALIZED", finalizedAt: new Date() } });
    const before = await letter();
    expect(await getEditableDocument(t.ctx, { documentId: letterId })).toMatchObject({ repaired: false, live: { state: { fields: { [KEY]: { value: "25 Nov 2026" } } } } });
    expect(await letter()).toEqual(before);
  }, 60_000);

  it("without live fields, says what to look at, and nothing once its agreement gives that date", async () => {
    const { letterId, setDay } = await older();
    await db.$executeRaw`UPDATE "GeneratedDocument" SET "liveState" = NULL, "placeholderData" = '{"agreement.effectiveDate":"25 Nov 2026"}'::jsonb WHERE id = ${letterId}`;
    const needs = async () => (await loadOpenPoints(t.ctx, [letterId])).get(letterId)!.needs;
    expect(await needs()).toEqual(["It was made with 25 Nov 2026 as the effective date, but the agreement says on signing. Make it again, or check that the date is right."]);
    await setDay("2026-11-25");
    expect(await needs()).toEqual([]);
  }, 60_000);
});

describe("an agreement that changes after its document is made", () => {
  it("activated later: the open question is filled in with that day, says from where, and is seen before it is finalised (S5)", async () => {
    const { id } = await t.agreement(t.template.id, []);
    const documentId = await madeFor(id);
    await db.serviceAgreement.update({ where: { id }, data: { activatedAt: new Date("2026-12-10T02:00:00Z"), status: "EFFECTIVE" } });
    const { live, dateNotice, mended } = await getEditableDocument(t.ctx, { documentId });
    expect(live!.state.fields[KEY]).toMatchObject({ value: "10 Dec 2026", source: "agreement", sourceNote: "the day it was activated" });
    expect([dateNotice, mended]).toEqual(["This draft had no effective date and now shows 10 Dec 2026, the day the agreement was activated.", false]);
    await expect(finaliseGeneratedDocument(t.ctx, { documentId })).rejects.toThrow("the day the agreement was activated");
  }, 60_000);

  it("loses its date: the words typed for the document come back, and the date goes (M2)", async () => {
    const { id } = await t.agreement(t.template.id, []);
    await db.serviceAgreement.update({ where: { id }, data: { effectiveDate: new Date("2027-01-05") } });
    const documentId = await madeFor(id, { [KEY]: " The Date Of Signing " });
    const made = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(said(made.content)).toBe("5 January 2027");
    await db.serviceAgreement.update({ where: { id }, data: { effectiveDate: null } });
    const { live, dateNotice } = await getEditableDocument(t.ctx, { documentId });
    expect(said(renderLiveHtml(live!))).toBe(WORDS);
    expect(live!.state.fields[KEY]!.source).toBe("batch");
    expect(dateNotice).toBe("This draft printed 5 Jan 2027 as the effective date and now shows the date of signing, as it was typed for this document.");
    await expect(finaliseGeneratedDocument(t.ctx, { documentId })).rejects.toThrow("Read it and save it, then finalise.");
  }, 60_000);

  it("leaves no room for a blank, nor for the words while it names a day: Save puts the day in, says so, and the draft can be finalised", async () => {
    const save = async (documentId: string, value: string) => {
      const { live, revision, companyId } = await getEditableDocument(t.ctx, { documentId });
      const { dateInstead } = await loadLiveEditor(t.ctx, { documentId, companyId, live: live! });
      const state = setField(live!.state, { key: KEY, person: null }, { value, source: "person", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: t.userId });
      const { date } = await saveLiveDocument(t.ctx, { documentId, revision, contentJson: live!.doc, liveState: state });
      return { dateInstead, date };
    };
    for (const [change, value, now, because, forWords] of [
      [{ effectiveDate: new Date("2027-01-05") }, WORDS, "5 January 2027", "The agreement has 5 Jan 2027", true],
      [{ effectiveDate: new Date("2027-01-05") }, "", "5 January 2027", "The agreement has 5 Jan 2027", true],
      [{ activatedAt: new Date("2026-12-10T02:00:00Z"), status: "EFFECTIVE" as const }, "", "10 December 2026", "The agreement was activated on 10 Dec 2026", false],
    ] as const) {
      const { id } = await t.agreement(t.template.id, []);
      await db.serviceAgreement.update({ where: { id }, data: change });
      const documentId = await madeFor(id);
      const { dateInstead, date } = await save(documentId, value);
      expect(dateInstead).toEqual({ text: because, forWords });
      expect(date).toMatchObject({ because, field: { source: "agreement" } });
      expect(said((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content)).toBe(now);
      expect(await getEditableDocument(t.ctx, { documentId })).toMatchObject({ repaired: false, dateNotice: null });
      await finaliseGeneratedDocument(t.ctx, { documentId });
    }
    // A day somebody types stays, and so do the words for an agreement that was only activated.
    const { id } = await t.agreement(t.template.id, []);
    await db.serviceAgreement.update({ where: { id }, data: { activatedAt: new Date("2026-12-10T02:00:00Z"), status: "EFFECTIVE" } });
    const documentId = await madeFor(id);
    for (const [value, now] of [["5 Jan 2027", "5 January 2027"], [WORDS, WORDS]] as const) {
      expect((await save(documentId, value)).date).toBeUndefined();
      expect(said((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content)).toBe(now);
    }
  }, 60_000);

  it("leaves a changed draft out of a big zip for the true reason, though it has a PDF", async () => {
    const { id } = await t.agreement(t.template.id, []);
    const ids: string[] = [];
    for (let at = 0; at <= MAX_ZIP_PRINTED; at += 1) ids.push(await madeFor(id));
    await db.serviceAgreement.update({ where: { id }, data: { effectiveDate: new Date("2027-01-05") } });
    const { skipped } = await buildGeneratedZip(t.ctx, { documentIds: ids });
    expect(skipped).toMatchObject([{ id: ids.at(-1), code: "changed-draft", reason: "It shows something else than when it was last saved, so its PDF has to be made again. Open it and save it, or download fewer at once." }]);
  }, 120_000);

  it("prints the words in their own letters, however they were typed", async () => {
    const { id } = await t.agreement(t.template.id, []);
    const documentId = await madeFor(id, { [KEY]: " The Date Of Signing " });
    expect(said((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).content)).toBe(WORDS);
  }, 60_000);

  it("a page that says a date is the agreement's when it is not is saved without it", async () => {
    const { letterId, make, letter } = await letterOf();
    await make();
    const { live, revision } = await getEditableDocument(t.ctx, { documentId: letterId });
    const state = setField(live!.state, { key: KEY, person: null }, { value: "25 Nov 2026", source: "agreement", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: t.userId });
    await saveLiveDocument(t.ctx, { documentId: letterId, revision, contentJson: live!.doc, liveState: state });
    expect(said((await letter()).content)).toBe("?");
  }, 60_000);
});

// S4: the date typed on the letter never reached the agreement.
describe("a date typed in the document while its agreement has none", () => {
  const canGive = async (documentId: string, ctx = t.ctx) => {
    const { live, companyId } = await getEditableDocument(ctx, { documentId });
    return (await loadLiveEditor(ctx, { documentId, companyId, live: live! })).agreementDate;
  };

  it("stays in the document, and goes into the agreement only when somebody presses for it, checked and recorded", async () => {
    const letter = await letterOf();
    await letter.make();
    await type(letter.letterId, "2027-01-05");
    const agreement = () => db.serviceAgreement.findUniqueOrThrow({ where: { id: letter.agreementId } });
    expect((await agreement()).effectiveDate).toBeNull();
    expect(await canGive(letter.letterId)).toEqual({ canGive: true });
    await expect(giveEffectiveDate(t.ctx, { documentId: letter.letterId, day: "2027-02-31" })).rejects.toThrow();
    await giveEffectiveDate(t.ctx, { documentId: letter.letterId, day: "2027-01-05" });
    expect((await agreement()).effectiveDate).toEqual(new Date("2027-01-05"));
    expect(await db.auditLog.findFirst({ where: { workspaceId: t.workspaceId, resourceId: letter.agreementId, action: "SERVICE_AGREEMENT_UPDATED" }, orderBy: { at: "desc" } })).toMatchObject({ actorId: t.userId, after: { effectiveDate: "2027-01-05" } });
    // Once it has one the press is gone, a second one is refused, and the letter made again still says the same.
    expect(await canGive(letter.letterId)).toBeNull();
    await expect(giveEffectiveDate(t.ctx, { documentId: letter.letterId, day: "2027-01-06" })).rejects.toThrow("Reload the page");
    await letter.make();
    expect(said((await letter.letter()).content)).toBe("5 January 2027");
  }, 60_000);

  it("asks before it unlocks a finalised letter of the agreement, and then says which one it unlocked", async () => {
    const letter = await letterOf();
    await letter.make();
    await type(letter.letterId, WORDS);
    await finaliseGeneratedDocument(t.ctx, { documentId: letter.letterId });
    const documentId = await madeFor(letter.agreementId, { [KEY]: "2027-01-05" });
    const { title } = await letter.letter();
    const state = async () => [(await letter.letter()).status, (await db.serviceAgreement.findUniqueOrThrow({ where: { id: letter.agreementId } })).effectiveDate];
    expect(await giveEffectiveDate(t.ctx, { documentId, day: "2027-01-05" })).toMatchObject({ asks: title, unlocked: null });
    expect(await state()).toEqual(["FINALIZED", null]);
    expect(await giveEffectiveDate(t.ctx, { documentId, day: "2027-01-05", unlock: true })).toMatchObject({ asks: null, unlocked: title });
    expect(await state()).toEqual(["DRAFT", new Date("2027-01-05")]);
  }, 60_000);

  it("goes in at once when nothing would be unlocked", async () => {
    const letter = await letterOf();
    await letter.make();
    expect(await giveEffectiveDate(t.ctx, { documentId: letter.letterId, day: "2027-01-05" })).toMatchObject({ asks: null, unlocked: null });
  }, 60_000);

  it("is not offered, and refused, once the agreement is active or for a person who may not edit it", async () => {
    const letter = await letterOf();
    await letter.make();
    await type(letter.letterId, "2027-01-05");
    const role = await makeRole(t.workspaceId, [["generation", "READ"], ["generation", "UPDATE"], ["companies", "READ"], ["templates", "READ"], ["billing", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST Plain" });
    await makeMembership(user.id, t.workspaceId, role.id);
    const plain = personCtx(user.id, t.workspaceId, role.id);
    expect(await canGive(letter.letterId, plain)).toEqual({ canGive: false });
    await expect(giveEffectiveDate(plain, { documentId: letter.letterId, day: "2027-01-05" })).rejects.toThrow();
    await activateAgreement(t.ctx, { agreementId: letter.agreementId, reason: "ZZ UX TEST" });
    await expect(giveEffectiveDate(t.ctx, { documentId: letter.letterId, day: "2027-01-05" })).rejects.toThrow("can no longer be changed");
    expect((await db.serviceAgreement.findUniqueOrThrow({ where: { id: letter.agreementId } })).effectiveDate).toBeNull();
  }, 60_000);
});
