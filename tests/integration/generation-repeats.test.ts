// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import type { SignAnchors } from "@/lib/pdf/sign-anchor-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { loadPersonQuestions } from "@/server/generation/person-answers/load-person-questions";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { validateBatchItem } from "@/server/generation/validate-batch-item";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Chrome is not under test here (sign-anchors.test.ts prints for real); each mark comes back with a place of its own.
vi.mock("@/lib/pdf/html-to-signable-pdf", async () => {
  const { linkSignMarks } = await import("@/lib/pdf/link-sign-marks");
  return {
    htmlToSignablePdf: async ({ html }: { html: string }) => ({
      bytes: new TextEncoder().encode("%PDF-1.4 ZZ UX TEST"),
      anchors: linkSignMarks(html).marks.map(({ mark }, index) => ({ ...mark, page: 1, x: 0.1, y: index / 100, width: 0.3, height: 0.05 })),
    }),
  };
});

const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["companies", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["contacts", "READ"]];
const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const sign = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } };
const section = (id: string, repeat: SectionAttrs["repeat"], content: object[], more: Partial<SectionAttrs> = {}) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), repeat, ...more }, content });
// Made-up numbers, not real people's.
const IDS = ["S1234567D", "S7654321Z"];
const workspaces: string[] = [];
let unique = 0;

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, content: object[], names: string[]) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const user = await makeUser({ name: "ZZ UX TEST Preparer" });
  const role = await makeRole(ws.id, GRANTS);
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  unique += 1;
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "2018" + String(unique).padStart(5, "0") + "K", name: "ZZ UX TEST Co", entityType: "PRIVATE_LIMITED", status: "LIVE" } });
  const officers = [];
  for (const [index, name] of names.entries()) {
    const id = IDS[index] ?? "S00000" + String(index).padStart(2, "0") + "A";
    officers.push(await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: company.id, role: index % 2 ? "NOMINEE_DIRECTOR" : "DIRECTOR", name, idNumberEncrypted: encryptText(id), idNumberPrefix: "S", idNumberLast4: id.slice(-4), idNumberHash: ws.id + id, identificationType: "NRIC" } }));
  }
  const template = (await createTemplate(ctx, { name: "ZZ UX TEST Resolution", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value;
  const start = (more: object = {}) => startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues: {}, ...more } as Parameters<typeof startGenerationBatch>[1]);
  const make = async (more: object = {}) => {
    const started = await start(more);
    const item = started.items[0]!;
    const result = await generateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId });
    const document = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
    const audit = await db.auditLog.findFirst({ where: { workspaceId: ws.id, action: "GENERATION_ID_NUMBERS_INCLUDED", resourceId: started.batchId } });
    return { result, document, audit, anchors: (document.signAnchors as SignAnchors | null)?.anchors ?? [] };
  };
  return { ws, ctx, company, officers, template, start, make };
}

describe("a section for each person", () => {
  it("prints everyone on record by default, nominee directors too, and gives each a signature line of their own", async () => {
    const t = await setup("repeat-all", [section("sign", "directors", [line("I, {{director.name}}"), sign])], ["ZZ Tan", "ZZ Tan"]);
    const { result, document, anchors } = await t.make();
    expect(result).toMatchObject({ status: "GENERATED", missing: [] });
    expect(document.content.match(/I, ZZ Tan/g)).toHaveLength(2);
    expect(anchors.map((one) => one.person?.key).sort()).toEqual(t.officers.map((one) => "officer:" + one.id).sort());
    expect(new Set(anchors.map((one) => one.key)).size).toBe(2);
    expect(document.signAnchors).toMatchObject({ pdfFileId: document.pdfFileId });
  });

  it("prints only who was picked, and reads, prints and audits only their ID numbers", async () => {
    const t = await setup("repeat-picked", [section("id", "directors", [line("{{director.name}} {{director.identificationNumber}}")])], ["ZZ Tan", "ZZ Lim"]);
    const { document, audit } = await t.make({ people: { [t.company.id]: { "repeat.directors": ["officer:" + t.officers[1]!.id] } } });
    expect(document.content).toContain("ZZ Lim " + IDS[1]);
    expect(document.content).not.toContain("ZZ Tan");
    expect(audit?.after).toEqual({ fields: ["director.identificationNumber"], count: 1 });
    expect(JSON.stringify(document.placeholderData)).not.toContain(IDS[1]);
  });

  it("reads no ID number for a section that is off, or for people its rule leaves out", async () => {
    const number = [line("{{director.identificationNumber}}")];
    const t = await setup("repeat-rule", [line("ZZ"), section("off", "directors", number, { use: "off" }), section("companies", "directors", number, { rule: { field: "director.isCorporate", op: "truthy" } })], ["ZZ Tan"]);
    const { document, audit } = await t.make();
    expect(document.content).not.toContain(IDS[0]);
    expect(audit).toBeNull();
  });

  it("an answer about each person prints with that person, and a field with no value blocks finalising", async () => {
    const t = await setup("repeat-answers", [section("shares", "directors", [line("{{director.name}} takes {{item.shares}}, of {{director.address}}")])], ["ZZ Tan", "ZZ Lim"]);
    const [questions] = await loadPersonQuestions(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id] });
    expect(questions).toMatchObject({ section: "repeat.directors", fields: [{ key: "shares", label: "Shares" }], usedBy: [{ templateId: t.template.id, sections: ["shares"] }] });
    expect(questions!.companies[0]!.officers).toHaveLength(2);
    const [tan, lim] = t.officers.map((one) => "officer:" + one.id);
    const input = { people: { [t.company.id]: { "repeat.directors": [lim, tan] } }, personAnswers: { [t.company.id]: { "repeat.directors": { [tan!]: { shares: "10" }, [lim!]: { shares: "20" } } } } };
    const { result, document } = await t.make(input);
    expect(document.content).toMatch(/ZZ Lim takes 20[\s\S]*ZZ Tan takes 10/);
    expect(result.missing).toEqual(["director.address"]);
    const started = await t.start(input);
    expect((await validateBatchItem(t.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId })).missing).toEqual(["director.address"]);
  });

  it("a list of contacts prints whoever is picked, the company's contacts when nobody chose, and nobody when none is picked", async () => {
    const t = await setup("repeat-contacts", [line("ZZ"), section("Agents", "contacts", [line("Agent {{contact.name}}")])], []);
    const contacts = [];
    for (const name of ["ZZ Ong", "ZZ Koh"]) contacts.push(await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName: name } }));
    await db.companyContact.create({ data: { workspaceId: t.ws.id, companyId: t.company.id, contactId: contacts[0]!.id, relationship: "Agent" } });
    const people = (keys: string[]) => ({ people: { [t.company.id]: { "repeat.contacts.zz-agents": keys } } });
    const agents = async (input: object) => (await t.make(input)).document.content.match(/Agent [\w ]+/g);
    expect(await agents(people(["contact:" + contacts[1]!.id]))).toEqual(["Agent ZZ Koh"]);
    expect(await agents({})).toEqual(["Agent ZZ Ong"]);
    expect(await agents(people([]))).toBeNull();
  });
});
