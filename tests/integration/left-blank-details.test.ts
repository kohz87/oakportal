// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { documentDetailPairs } from "@/app/(staff)/documents/generated/[id]/_lib/document-detail-pairs";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { setField } from "@/lib/live-doc/set-field";
import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { assertNoMissingPlaceholders } from "@/server/generation/assert-no-missing-placeholders";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// What documents made from a converted Word template tell of the details of people that are empty, through the server. Chrome is not under test here.
vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async () => ({ bytes: new TextEncoder().encode("%PDF-1.4 ZZ UX TEST"), anchors: [] }) }));

const LIST = "repeat.shareholders";
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"]];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (repeat: SectionAttrs["repeat"], rule: SectionAttrs["rule"], ...lines: string[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs("s-" + repeat, "ZZ " + repeat, "on"), repeat, rule }, content: lines.map(line) });
const HOLDERS = section("shareholders", null, "{{shareholder.name}} of {{shareholder.address}}");
const KNOWN: SectionAttrs["rule"] = { field: "shareholder.address", op: "truthy" };
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, content: TiptapNode[] = [line("ZZ start"), HOLDERS], converted = true) {
  const user = await makeVaultUser(label, GRANTS);
  const { workspaceId, company, ctx } = user;
  workspaces.push(workspaceId);
  const holder = (name: string, address: string | null, companyId = company.id) => db.companyShareholder.create({ data: { workspaceId, companyId, name, address, shareClass: "ORDINARY", numberOfShares: BigInt(100), isCurrent: true } });
  const doc = { type: "doc", ...(converted ? { attrs: { emptyDetails: "nothing" } } : {}), content };
  const template = await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Left blank", content: "", createdById: user.userId, placeholders: [], contentJson: doc as unknown as Prisma.InputJsonObject } });
  const make = async (companyIds = [company.id]) => {
    const started = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds, masterValues: {} });
    const made = [];
    for (const { itemId, documentId, companyId } of started.items) made.push({ documentId, companyId, ...(await generateBatchItem(ctx, { batchId: started.batchId, itemId })) });
    return made;
  };
  const left = async (documentId: string) => (await getGeneratedDocument(ctx, { documentId })).document.leftBlank;
  const open = async (documentId: string) => {
    const { live, revision } = await getEditableDocument(ctx, { documentId });
    return { live: live!, revision };
  };
  const save = async (documentId: string, change: (live: LiveDocument) => LiveDocument) => {
    const { live, revision } = await open(documentId);
    const next = change(live);
    return saveLiveDocument(ctx, { documentId, revision, contentJson: next.doc, liveState: next.state });
  };
  return { ...user, holder, make, left, open, save };
}
const typeAddress = (value: string) => (live: LiveDocument): LiveDocument => ({
  ...live,
  state: setField(live.state, { key: "address", person: { list: LIST, key: live.state.people[LIST]!.find((one) => one.fields.address!.value.trim() === "" || one.fields.address!.source === "person")!.key } }, { value, source: "person", sourceNote: null, idKey: null, at: new Date().toISOString(), byId: null }),
});

describe("the details left blank in a document of a converted template (integration)", () => {
  it("are told on each document of a batch that has them, and stop nothing", async () => {
    const t = await setup("left-batch", [line("ZZ start"), HOLDERS, section("directors", null, "{{director.name}} of {{director.address}}, {{director.nationality}}")]);
    const other = await db.company.create({ data: { workspaceId: t.workspaceId, uen: "201812346K", name: "ZZ Harbourline Pte. Ltd." } });
    await t.holder("ZZ Lee", null);
    await t.holder("ZZ Tan", "1 ZZ Lane");
    await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name: "ZZ Ong", nationality: "SINGAPORE" } });
    await t.holder("ZZ Lim", "2 ZZ Lane", other.id);
    const made = await t.make([t.company.id, other.id]);
    const blanks = { [t.company.id]: ["shareholder.address", "director.address"], [other.id]: [] as string[] };
    expect(made).toHaveLength(2);
    for (const { companyId, documentId, status, missing, blank } of made) {
      expect({ status, missing, blank }).toEqual({ status: "GENERATED", missing: [], blank: blanks[companyId] });
      expect(await t.left(documentId)).toEqual(blanks[companyId]);
      const row = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
      expect(row.content).not.toContain('class="tpl-missing"');
      await expect(assertNoMissingPlaceholders(t.ctx, row)).resolves.toBeUndefined();
    }
    const pairs = documentDetailPairs({ companyId: null, companyName: "", createdByName: "", updatedAt: new Date(), leftBlank: blanks[t.company.id] }, null);
    expect(pairs.at(-1)).toEqual(["Left blank", "Shareholder address, Director address"]);
  });

  it("follow what is still empty when the document is edited, and come back with an older version", async () => {
    const t = await setup("left-edit");
    await t.holder("ZZ Lee", null);
    const { documentId } = (await t.make())[0]!;
    expect(await t.left(documentId)).toEqual(["shareholder.address"]);
    await t.save(documentId, typeAddress("3 ZZ Road"));
    expect(await t.left(documentId)).toEqual([]);
    await t.save(documentId, typeAddress(""));
    expect(await t.left(documentId)).toEqual(["shareholder.address"]);
    await restoreDocumentVersion(t.ctx, { documentId, number: 2, seenVersion: 3 });
    expect(await t.left(documentId)).toEqual([]);
    // A version from before the notes said it.
    const first = await db.generatedDocumentVersion.findFirstOrThrow({ where: { documentId, number: 1 } });
    await db.generatedDocumentVersion.update({ where: { id: first.id }, data: { summary: { ...(first.summary as Prisma.JsonObject), diagnostics: { missing: [] } } } });
    await restoreDocumentVersion(t.ctx, { documentId, number: 1, seenVersion: 4 });
    expect(await t.left(documentId)).toEqual(["shareholder.address"]);
  });

  it("do not say which detail of a contact it is to somebody who may not read contacts", async () => {
    const t = await setup("left-contact", [line("ZZ start"), section("contacts", null, "{{contact.name}} {{contact.email}}")]);
    const contact = await db.contact.create({ data: { workspaceId: t.workspaceId, fullName: "ZZ Jo Lim", contactType: "INDIVIDUAL" } });
    await db.companyContact.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, contactId: contact.id, relationship: "Accountant" } });
    const { documentId } = (await t.make())[0]!;
    expect(await t.left(documentId)).toEqual(["contact.email"]);
    const role = await makeRole(t.workspaceId, [["generation", "READ"]]);
    const user = await makeUser({ name: "ZZ Reader" });
    await makeMembership(user.id, t.workspaceId, role.id);
    expect((await getGeneratedDocument(personCtx(user.id, t.workspaceId, role.id), { documentId })).document.leftBlank).toEqual([HIDDEN_CONTACT_KEY]);
  });
});

describe("a condition on a detail nobody knows of a person (integration)", () => {
  const ASKING = section("shareholders", KNOWN, "{{shareholder.name}} of {{shareholder.address}}");
  const REFUSED = "This template has conditions on fields Oakportal has no data for yet: shareholder.address.";

  it("refuses the document of a converted template, and is simply not met in any other", async () => {
    for (const converted of [true, false]) {
      const t = await setup("left-rule-" + converted, [line("ZZ start"), ASKING], converted);
      await t.holder("ZZ Tan", "1 ZZ Lane");
      expect((await t.make())[0]).toMatchObject({ status: "GENERATED" });
      await t.holder("ZZ Lee", null);
      expect((await t.make())[0]).toMatchObject(converted ? { status: "FAILED", message: REFUSED } : { status: "GENERATED" });
    }
  });

  it("refuses to add that person to a document that is there", async () => {
    const t = await setup("left-rule-add", [line("ZZ start"), ASKING]);
    await t.holder("ZZ Tan", "1 ZZ Lane");
    const { documentId } = (await t.make())[0]!;
    const lee = await t.holder("ZZ Lee", null);
    const key = "shareholder:" + lee.id;
    await expect(pickLivePeople(t.ctx, { documentId, list: LIST, person: key })).rejects.toThrow(REFUSED);
    const person: LivePerson = { key, idKey: null, fields: { name: { value: "ZZ Lee", source: "company" } } };
    await expect(t.save(documentId, (live) => addPerson(live, LIST, person))).rejects.toThrow(REFUSED);
  });
});
