// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { generateBatchItemAction } from "@/app/(staff)/documents/generate/actions/generate-batch-item-action";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { loadCompanyPeople } from "@/server/generation/sources/load-company-people";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRecordFixture } from "./helpers/make-record-fixture";

const session = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => session.ctx }));
// The PDF itself is not under test here.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

const EMAIL = "zz.hidden@example.test";
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// A template whose sections are decided by the primary contact, by the picked director's email and by the company, and a company whose contact has
// a name and an email but no phone, and whose director's email is only in the contacts.
async function setup(label: string) {
  const t = await makeRecordFixture(label);
  workspaces.push(t.ws.id);
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (id: string, use: SectionAttrs["use"], field: string, op: "truthy" | "equals", value = "") => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, use), rule: op === "truthy" ? { field, op } : { field, op, value } }, content: [line("ZZ " + id)] });
  const contentJson = { type: "doc", content: [line("Dear {{contact.name}}, {{contact.phone}}. {{nominee.name}} {{nominee.phone}} {{bank}}"), section("mail", "off", "contact.email", "equals", EMAIL), section("phone", "on", "contact.phone", "truthy"), section("director", "off", "nominee.email", "truthy"), section("company", "off", "company.name", "equals", "ZZ Kopi")] };
  const made = await t.oakportal(["contact.name"]);
  await db.documentTemplate.update({ where: { id: made.id }, data: { contentJson: contentJson as Prisma.InputJsonObject, placeholders: [{ key: "bank" }, { type: "field", key: "nominee.name", valueType: "person", options: ["directors"] }] } });
  const company = await t.company("ZZ Kopi");
  const contact = async (fullName: string, email: string | null) => {
    const one = await db.contact.create({ data: { workspaceId: t.ws.id, contactType: "INDIVIDUAL", fullName } });
    if (email) await db.contactDetail.create({ data: { workspaceId: t.ws.id, contactId: one.id, detailType: "EMAIL", value: email } });
    return one;
  };
  await db.companyContact.create({ data: { workspaceId: t.ws.id, companyId: company.id, contactId: (await contact("ZZ Hidden", EMAIL)).id, relationship: "Primary", isPrimary: true } });
  await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: company.id, role: "DIRECTOR", name: "ZZ Tan", contactId: (await contact("ZZ Tan", "zz.tan@example.test")).id } });
  const tan = (await loadCompanyPeople(t.plain, company.id)).people.find(({ name }) => name === "ZZ Tan")!;
  const companyAnswers = { [company.id]: { "nominee.name": { person: tan.key, origin: "listed" as const } } };
  const read = async (ctx: Ctx, person: Record<string, boolean> = {}) => (await openSetupDocuments(ctx, { templateIds: [made.id], companyId: company.id, open: [made.id], companyAnswers, sections: { batch: {}, companies: { [company.id]: { [made.id]: person } } } })).documents[0]!;
  return { ...t, template: made, company, companyAnswers, read };
}

describe("somebody who may not read contacts", () => {
  it("is told only whether a section is on, never the contact's value or that there is none", async () => {
    const t = await setup("contact-rules");
    const decided = ({ live }: Awaited<ReturnType<typeof t.read>>) => live.state.sectionOrder.filter((id) => id !== "text-1").map((id) => [id, live.state.sections[id]!.on]);
    const seen = await t.read(t.full);
    expect([seen.held, seen.live.state.fields["contact.name"]!.value]).toEqual([[], "ZZ Hidden"]);
    const told = await t.read(t.plain);
    expect(told.held).toEqual(["mail", "phone", "director"]);
    // The template's own rule names an address; nothing the records hold is told.
    expect(JSON.stringify([told.live.state, told.record])).not.toMatch(/example\.test|ZZ Hidden/);
    // Nor by its section, that waits for a phone number the contact does not have.
    expect([seen.live.state.sections.phone!.by, told.live.state.sections.phone!.by]).toEqual(["default", "rule"]);
    // Not even that the contact has no phone: a blank and a value read the same.
    expect([told.live.state.fields["contact.name"]!.value, told.live.state.fields["contact.phone"]!.value]).toEqual([HIDDEN_CONTACT_VALUE, HIDDEN_CONTACT_VALUE]);
    // The page has the sections the documents then have, and a tick still wins.
    expect(decided(told)).toEqual(decided(seen));
    const started = await startGenerationBatch(t.plain, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: { bank: "" }, companyAnswers: t.companyAnswers });
    const item = await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: started.items[0]!.itemId } });
    expect((item.configuration as { sections: { id: string; on: boolean }[] }).sections.map(({ id, on }) => [id, on])).toEqual(decided(told));
    expect(decided(await t.read(t.plain, { mail: false }))[0]).toEqual(["mail", false]);
  });

  it("hears after generating only that a contact detail is missing", async () => {
    const t = await setup("contact-missing");
    const run = async (ctx: Ctx) => {
      const started = await startGenerationBatch(ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: { bank: "" }, companyAnswers: t.companyAnswers });
      session.ctx = ctx;
      const result = await generateBatchItemAction({ batchId: started.batchId, itemId: started.items[0]!.itemId });
      return result.ok ? [...result.missing].sort() : result.error;
    };
    expect(await run(t.full)).toEqual(["bank", "contact.phone", "nominee.phone"]);
    expect(await run(t.plain)).toEqual(["bank", "hidden.contactDetail"]);
  });
});
