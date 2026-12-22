// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { replacePerson } from "@/lib/live-doc/people/replace-person";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import type { SignAnchor, SignAnchors } from "@/lib/pdf/sign-anchor-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SIGNATURE, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { newSignatureId } from "@/lib/templates/signatures/new-signature-id";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { countQueries } from "./helpers/count-queries";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// The whole way of a signature block, from the template to the box somebody signs in, through the server. Chrome is not under test here: every
// marked line gets a place of its own, ten to a page, in a real PDF that differs each time it is printed.
const prints = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/lib/pdf/html-to-signable-pdf", async () => {
  const { linkSignMarks } = await import("@/lib/pdf/link-sign-marks");
  const { makePdfBytes } = await import("./helpers/make-pdf-bytes");
  return {
    htmlToSignablePdf: async ({ html }: { html: string }) => {
      const anchors = linkSignMarks(html).marks.map(({ mark }, i) => ({ ...mark, page: 1 + Math.floor(i / 10), x: 0.1, y: (i % 10) / 10, width: 0.3, height: 0.05 }));
      const pages = Array.from({ length: anchors.at(-1)?.page ?? 1 }, (_, i) => "ZZ UX TEST print " + ++prints.count + " page " + i);
      return { bytes: await makePdfBytes(pages), anchors };
    },
  };
});

const LIST = "repeat.directors";
// Made-up numbers, not real people's.
const IDS = ["S1234567D", "S7654321Z", "T1112223A", "T2223334B", "T3334445C", "T4445556D"];
const DOCUMENTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["contacts", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"]];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const sign = (role: string): TiptapNode => ({ type: OAK_SIGNATURE, attrs: { role, fields: ["signature", "date"] } });
const section = (id: string, more: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...more }, content });
const DIRECTORS = section("directors", { repeat: "directors" }, line("I, {{director.name}}, {{director.identificationNumber}}"), sign("Director"));
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  process.env.MAIL_MODE = "outbox";
  process.env.APP_PUBLIC_URL = "https://sign.example.com";
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, content: TiptapNode[], names: string[], options: { picks?: (keys: string[]) => Record<string, string[]>; beforeMade?: (keys: string[]) => Promise<unknown> } = {}) {
  const user = await makeVaultUser(label, [...DOCUMENTS, ["companies", "READ"]]);
  const { workspaceId, company, ctx } = user;
  workspaces.push(workspaceId);
  let joined = 0;
  const join = (name: string) => {
    const number = IDS[joined]!;
    joined += 1;
    return db.companyOfficer.create({ data: { workspaceId, companyId: company.id, role: "DIRECTOR", name, idNumberEncrypted: encryptText(number), idNumberPrefix: number[0]!, idNumberLast4: number.slice(-4), idNumberHash: "zz-" + number, identificationType: "NRIC" } });
  };
  const leave = (key: string) => db.companyOfficer.update({ where: { id: key.slice("officer:".length) }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 86_400_000) } });
  const keys: string[] = [];
  for (const name of names) keys.push("officer:" + (await join(name)).id);
  const template = await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Signing", content: "", createdById: user.userId, placeholders: [], contentJson: { type: "doc", content } as unknown as Prisma.InputJsonObject } });
  const started = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues: {}, ...(options.picks ? { people: { [company.id]: options.picks(keys) } } : {}) });
  const { itemId, documentId } = started.items[0]!;
  await options.beforeMade?.(keys);
  const made = await generateBatchItem(ctx, { batchId: started.batchId, itemId });
  expect(made).toMatchObject({ status: "GENERATED" });
  const row = () => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
  const save = async (change: (live: LiveDocument) => LiveDocument, by = ctx) => {
    const { live, revision } = await getEditableDocument(by, { documentId });
    const next = change(live!);
    return saveLiveDocument(by, { documentId, revision, contentJson: next.doc, liveState: next.state });
  };
  const anchors = async (): Promise<SignAnchor[]> => ((await row()).signAnchors as SignAnchors | null)?.anchors ?? [];
  const finalise = (by = ctx) => finaliseGeneratedDocument(by, { documentId });
  const unlock = () => unlockGeneratedDocument(ctx, { documentId, reason: "ZZ UX TEST change" });
  const signer = (name: string, key?: string) => ({ name, email: name.toLowerCase().replace(/\W+/g, ".") + "@example.com", type: "SIGNER" as const, ...(key ? { officerId: key.slice("officer:".length) } : {}) });
  const envelope = async (recipients: ReturnType<typeof signer>[]) => {
    const { envelopeId } = await createEnvelopeDraft(ctx, { title: "ZZ UX TEST Signing", companyId: company.id });
    const { envelopeDocumentId, originalHash } = await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: documentId } });
    const saved = await setEnvelopeRecipients(ctx, { envelopeId, signingOrder: "PARALLEL", recipients });
    return { envelopeId, envelopeDocumentId, originalHash, recipients: saved.recipients };
  };
  const boxes = (envelopeId: string) => db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } });
  return { ...user, keys, documentId, join, leave, row, save, anchors, finalise, unlock, signer, envelope, boxes };
}
type Boxes = Awaited<ReturnType<Awaited<ReturnType<typeof setup>>["boxes"]>>;
const asInput = (boxes: Boxes) => boxes.map((box) => ({ envelopeDocumentId: box.documentId, recipientId: box.recipientId, page: box.pageNumber, x: box.xPercent, y: box.yPercent, width: box.widthPercent, height: box.heightPercent, type: box.type as "SIGNATURE", label: box.label ?? "" }));

describe("the boxes of a live document's signature blocks (integration)", () => {
  it("after any changes of sections, people, blocks and records, finalised again: one box or a warning for each block, and no box on another's line", async () => {
    const step = fc.record({ what: fc.constantFrom("toggle", "person", "delete", "insert", "replace", "refresh", "finalise"), at: fc.nat(11), on: fc.boolean() });
    let checked = 0;
    let run = 0;
    await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 4, maxLength: 9 }), async (steps) => {
      run += 1;
      const written = [line("{{#each officers as officer}}"), line("Listed {{officer.name}}"), sign("Listed"), line("{{/each}}")];
      const t = await setup("sign-boxes-" + run, [
        section("text", { use: "required" }, line("ZZ of {{company.name}}"), sign("Chairman"), sign("Secretary")),
        section("off", { use: "off", repeat: "directors" }, line("{{director.name}}"), sign("Consent")),
        DIRECTORS,
        section("written", {}, ...written),
      ], ["ZZ Tan", "ZZ Lim"]);
      await t.finalise();
      const { envelopeId, envelopeDocumentId, recipients } = await t.envelope([t.signer("ZZ Tan", t.keys[0]), t.signer("ZZ Lim", t.keys[1])]);
      const owner = (anchor: SignAnchor) => anchor.role + "/" + (anchor.person ? anchor.person.key : "");
      // Whose line each box was put on, by the box.
      let ownerOf = new Map<string, string>();
      const check = async () => {
        const [anchors, now, listed] = [await t.anchors(), await t.boxes(envelopeId), await listUnassignedBlocks(t.ctx, envelopeId)];
        const byKey = new Map(anchors.map((anchor) => [anchor.key, anchor]));
        for (const box of now) {
          const anchor = byKey.get(box.anchorKey!)!;
          expect([box.pageNumber, box.xPercent, box.yPercent]).toEqual([anchor.page, anchor.x, anchor.y]);
          if (ownerOf.has(box.id)) expect(owner(anchor)).toBe(ownerOf.get(box.id));
          // One the server placed itself is on the line of the signer's own record.
          else expect(anchor.person?.key).toBe(t.keys[recipients.findIndex((one) => one.id === box.recipientId)]);
        }
        const open = new Set(listed.map((block) => block.key + "|signature"));
        for (const { key } of anchors.filter((anchor) => anchor.field === "signature")) expect(Number(open.has(key)) + now.filter((box) => box.anchorKey === key).length).toBe(1);
        const { warnings } = await validateEnvelopeForSend(t.ctx, { envelopeId });
        expect(warnings.some((one) => one.includes("no signature field"))).toBe(listed.length > 0);
        // A person assigns the first block that waits.
        const first = listed[0]?.boxes ?? [];
        const more = first.map((box) => ({ envelopeDocumentId, recipientId: recipients[0]!.id, page: box.pageNumber, x: box.xPercent, y: box.yPercent, width: box.widthPercent, height: box.heightPercent, type: box.type, label: box.label }));
        await setEnvelopeFields(t.ctx, { envelopeId, fields: [...asInput(now), ...more] });
        ownerOf = new Map((await t.boxes(envelopeId)).map((box) => [box.id, owner(byKey.get(box.anchorKey!)!)]));
        checked += 1;
      };
      await check();
      await t.unlock();
      let extra = 0;
      let blanks = 0;
      const here = [...t.keys];
      for (const { what, at, on } of [...steps, { what: "finalise", at: 0, on: true }]) {
        if (what === "finalise") {
          await t.finalise();
          await check();
          await t.unlock();
        } else if (what === "refresh") {
          if (on && extra < 3) here.push("officer:" + (await t.join("ZZ New " + ++extra)).id);
          else if (!on && here.length > 1) await t.leave(here.splice(at % here.length, 1)[0]!);
          await refreshLetterValues(t.ctx, t.documentId, { addJoined: at % 2 === 0 });
        } else {
          const { live } = await getEditableDocument(t.ctx, { documentId: t.documentId });
          const people = live!.state.people[LIST]!;
          const key = here[at % here.length]!;
          const add = people.some((one) => one.key === key) ? [] : (live!.state.removedPeople[LIST]?.filter((one) => one.key === key) ?? []);
          const fresh = add.length > 0 || people.some((one) => one.key === key) ? add : await pickLivePeople(t.ctx, { documentId: t.documentId, list: LIST, person: key });
          await t.save((now) => {
            if (what === "toggle") return toggleSection(now, ["off", "directors", "written"][at % 3]!, on, "person");
            if (what === "person") return on ? fresh.reduce((next, person) => addPerson(next, LIST, person), now) : removePerson(now, LIST, key);
            if (what === "replace") {
              const state = replacePerson(now.state, { list: LIST, key }, newSignatureId());
              // Their ID number is a blank now, and has to be typed before the document can be finalised.
              const person = [...state.people[LIST]!, ...(state.removedPeople[LIST] ?? [])].find((one) => one.key === key);
              if (person) person.fields.name = { value: "ZZ Other " + (blanks + 1), source: "person" };
              if (person) person.fields.identificationNumber = { value: "F" + String(1_000_000 + (blanks += 1)) + "K", source: "person" };
              return { ...now, state };
            }
            const holders = now.doc.content!.filter((node) => node.content!.some((child) => child.type === OAK_SIGNATURE));
            const holder = holders[at % Math.max(1, holders.length)];
            const edit = (content: TiptapNode[]) => {
              if (what === "insert") return content.toSpliced(at % (content.length + 1), 0, { type: OAK_SIGNATURE, attrs: { role: "Added " + newSignatureId(), fields: ["signature"], id: newSignatureId(), person: null } });
              const signs = content.filter((child) => child.type === OAK_SIGNATURE);
              return content.filter((child) => child !== signs[at % signs.length]);
            };
            return { ...now, doc: { ...now.doc, content: now.doc.content!.map((node) => (node === holder ? { ...node, content: edit(node.content!) } : node)) } };
          });
        }
      }
    }), { numRuns: 5, endOnFailure: true });
    expect(checked).toBeGreaterThan(9);
  }, 110_000);

  it("a section that was off when the document was made has its people, and their places to sign, once it is on", async () => {
    const t = await setup("sign-off-section", [line("ZZ"), { ...DIRECTORS, attrs: { ...DIRECTORS.attrs, use: "off" } }], ["ZZ Tan", "ZZ Lim"]);
    expect(await t.anchors()).toEqual([]);
    await t.save((now) => toggleSection(now, "directors", true, "person"));
    expect([...new Set((await t.anchors()).map((one) => one.person?.key))].sort()).toEqual([...t.keys].sort());
    expect((await t.row()).content).toContain("I, ZZ Lim, " + IDS[1]);
  });

  it("somebody picked for a section that is off who has left since does not stop the document, and is not in it", async () => {
    const t = await setup("sign-off-gone", [line("ZZ"), { ...DIRECTORS, attrs: { ...DIRECTORS.attrs, use: "off" } }], ["ZZ Tan", "ZZ Lim"], {
      picks: (keys) => ({ [LIST]: keys }),
      beforeMade: (keys) => db.companyOfficer.update({ where: { id: keys[0]!.slice("officer:".length) }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 86_400_000) } }),
    });
    await t.save((now) => toggleSection(now, "directors", true, "person"));
    expect([...new Set((await t.anchors()).map((one) => one.person?.name))]).toEqual(["ZZ Lim"]);
  });

  it("a second block for somebody who signs already is listed and warned about before sending, and gets no box by itself", async () => {
    const t = await setup("sign-second", [line("ZZ"), DIRECTORS], ["ZZ Tan"]);
    await t.finalise();
    const { envelopeId } = await t.envelope([t.signer("ZZ Tan", t.keys[0])]);
    expect((await validateEnvelopeForSend(t.ctx, { envelopeId })).warnings).toEqual([]);
    await t.unlock();
    await t.save((now) => ({ ...now, doc: { ...now.doc, content: now.doc.content!.map((node, i) => (i === 1 ? { ...node, content: [...node.content!, { type: OAK_SIGNATURE, attrs: { role: "Chairman", fields: ["signature"], id: newSignatureId(), person: null } }] } : node)) } }));
    await t.finalise();
    expect((await t.boxes(envelopeId)).map((box) => box.type)).toEqual(["SIGNATURE", "DATE_SIGNED"]);
    expect((await listUnassignedBlocks(t.ctx, envelopeId)).map((block) => block.who)).toEqual(["ZZ Tan, Chairman"]);
    const check = await validateEnvelopeForSend(t.ctx, { envelopeId });
    expect(check.ok).toBe(true);
    expect(check.warnings.join()).toContain("has a signature block with no signature field: ZZ Tan, Chairman (page 1). Choose who signs there");
  });

  it("a page that shows the document as it was before is refused, on save and on send, and changes nothing", async () => {
    const t = await setup("sign-stale", [line("ZZ"), DIRECTORS], ["ZZ Tan"]);
    await t.finalise();
    const { envelopeId, envelopeDocumentId, originalHash } = await t.envelope([t.signer("ZZ Tan", t.keys[0])]);
    const seen = { [envelopeDocumentId]: originalHash };
    const shown = asInput(await t.boxes(envelopeId));
    await setEnvelopeFields(t.ctx, { envelopeId, fields: shown, seen });
    await t.unlock();
    await t.save((now) => ({ ...now, doc: { ...now.doc, content: [{ ...now.doc.content![0]!, content: [sign("Witness"), line("ZZ")].map((node) => (node.type === OAK_SIGNATURE ? { ...node, attrs: { ...node.attrs, id: newSignatureId(), person: null } } : node)) }, ...now.doc.content!.slice(1)] } }));
    await t.finalise();
    const before = await t.boxes(envelopeId);
    await expect(setEnvelopeFields(t.ctx, { envelopeId, fields: shown, seen })).rejects.toThrow("Reload it to see them");
    await expect(sendEnvelope(t.ctx, { envelopeId, seen })).rejects.toThrow("Reload it to see them");
    await expect(sendEnvelope(t.ctx, { envelopeId, seen: {} })).rejects.toThrow("Reload it to see them");
    expect(await t.boxes(envelopeId)).toEqual(before);
    const reloaded = (await getEnvelope(t.ctx, { envelopeId })).documents.map((one) => [one.id, one.originalHash]);
    await sendEnvelope(t.ctx, { envelopeId, seen: Object.fromEntries(reloaded) as Record<string, string> });
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).not.toBe("DRAFT");
  });

  it("another person typed in a director's place loses their box, and is matched by record no more", async () => {
    const t = await setup("sign-another", [line("ZZ"), DIRECTORS], ["ZZ Tan"]);
    await t.finalise();
    const { envelopeId } = await t.envelope([t.signer("ZZ Tan", t.keys[0])]);
    await t.unlock();
    await t.save((now) => {
      const state = replacePerson(now.state, { list: LIST, key: t.keys[0]! }, newSignatureId());
      state.people[LIST]![0]!.fields.name = { value: "ZZ Ong", source: "person" };
      state.people[LIST]![0]!.fields.identificationNumber = { value: "F9998887K", source: "person" };
      return { ...now, state };
    });
    expect((await t.row()).content).toContain("I, ZZ Ong, F9998887K");
    await t.finalise();
    expect(await t.boxes(envelopeId)).toEqual([]);
    expect((await listUnassignedBlocks(t.ctx, envelopeId)).map((block) => block.who)).toEqual(["ZZ Ong, Director"]);
  });

  it("a page with dots for an ID number is not finalised: who may not print it is told whom to ask, who may reads it in full first", async () => {
    const t = await setup("sign-dots", [line("ZZ"), DIRECTORS], ["ZZ Tan"]);
    const role = await makeRole(t.workspaceId, DOCUMENTS);
    const user = await makeUser({ name: "ZZ UX TEST Junior" });
    await makeMembership(user.id, t.workspaceId, role.id);
    const junior = personCtx(user.id, t.workspaceId, role.id);
    await t.save((now) => ({ ...now, doc: { ...now.doc, content: [{ ...now.doc.content![0]!, content: [line("ZZ changed")] }, ...now.doc.content!.slice(1)] } }), junior);
    expect((await t.row()).content).toContain("••••");
    await expect(t.finalise(junior)).rejects.toThrow("Ask somebody who may");
    await expect(t.finalise()).rejects.toThrow("Read it, then finalise");
    expect((await t.row()).content).toContain(IDS[0]);
    await t.finalise();
    expect((await t.row()).status).toBe("FINALIZED");
  });

  it("a number the record holds only part of has to be typed", async () => {
    const t = await setup("sign-part", [line("ZZ"), DIRECTORS], ["ZZ Tan"]);
    await db.companyOfficer.update({ where: { id: t.keys[0]!.slice("officer:".length) }, data: { idNumberEncrypted: null } });
    await t.save((now) => ({ ...now, doc: { ...now.doc, content: [{ ...now.doc.content![0]!, content: [line("ZZ changed")] }, ...now.doc.content!.slice(1)] } }));
    await expect(t.finalise()).rejects.toThrow("Type the whole number");
  });
});

describe("a letter whose company has a new officer (integration)", () => {
  const each = [line("{{#each officers as officer}}"), line("Listed {{officer.name}}"), sign("Listed"), line("{{/each}}")];
  it("names them beside those who left, and adds them to every list when asked, each with a block to sign", async () => {
    const t = await setup("sign-joined", [section("text", {}, line("ZZ"), ...each), DIRECTORS], ["ZZ Tan", "ZZ Lim"]);
    await t.leave(t.keys[0]!);
    const key = "officer:" + (await t.join("ZZ Ong")).id;
    const told = await refreshLetterValues(t.ctx, t.documentId);
    expect(told).toMatchObject({ people: "ZZ Tan is no longer listed for this company, so they were taken out of this letter, and ZZ Ong is now listed but not in it.", left: expect.arrayContaining(["ZZ Tan"]) as unknown, joined: ["ZZ Ong"] });
    expect((await t.row()).content).not.toMatch(/ZZ Tan|ZZ Ong/);
    // Nobody is put in unasked, and they are named until they are.
    expect(await refreshLetterValues(t.ctx, t.documentId)).toMatchObject({ people: "ZZ Ong is now listed for this company but not in this letter.", left: [], joined: ["ZZ Ong"] });
    expect(await refreshLetterValues(t.ctx, t.documentId, { addJoined: true })).toMatchObject({ people: "ZZ Ong was added to this letter.", joined: [] });
    const { content, contentJson, liveState } = await t.row();
    expect(content.match(/Listed ZZ \w+/g)).toEqual(["Listed ZZ Lim", "Listed ZZ Ong"]);
    expect(content).toContain("I, ZZ Ong, " + IDS[2]);
    checkLiveJson({ contentJson, liveState });
    const signs = (await t.anchors()).filter((one) => one.field === "signature").map((one) => one.person?.key ?? one.role);
    expect(signs).toEqual(["Listed", "Listed", t.keys[1], key]);
    expect(await refreshLetterValues(t.ctx, t.documentId)).toMatchObject({ people: "", joined: [] });
  });

  it("somebody whose post was linked to a contact since has neither left nor joined", async () => {
    const t = await setup("sign-linked", [section("text", {}, line("ZZ"), ...each), DIRECTORS], ["ZZ Tan"]);
    const contact = await db.contact.create({ data: { workspaceId: t.workspaceId, contactType: "INDIVIDUAL", fullName: "ZZ Tan" } });
    await db.companyOfficer.update({ where: { id: t.keys[0]!.slice("officer:".length) }, data: { contactId: contact.id } });
    expect(await refreshLetterValues(t.ctx, t.documentId)).toMatchObject({ people: "", left: [], joined: [] });
    expect((await t.anchors()).filter((one) => one.field === "signature")).toHaveLength(2);
  });

  it("reads the company once, however many people the letter lists", async () => {
    const counted = async (label: string, names: string[]) => {
      const t = await setup(label, [line("ZZ"), DIRECTORS], names);
      await t.leave(t.keys[0]!);
      const { result, queries } = await countQueries(() => refreshLetterValues(t.ctx, t.documentId));
      expect(result!.left).toEqual([names[0]]);
      return queries;
    };
    const few = await counted("sign-few", ["ZZ A", "ZZ B"]);
    // Printing audits each ID number that stays, so a few more statements are fine; a company read for each person is not.
    expect(await counted("sign-many", ["ZZ A", "ZZ B", "ZZ C", "ZZ D", "ZZ E", "ZZ F"])).toBeLessThanOrEqual(few + 4);
  });
});
