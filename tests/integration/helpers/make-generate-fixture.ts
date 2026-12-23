import type { Prisma } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { createTemplate } from "@/server/templates/create-template";
import { makeMembership } from "./make-membership";
import { makeRecordFixture } from "./make-record-fixture";
import { makeRole } from "./make-role";
import { makeUser } from "./make-user";
import { personCtx } from "./person-ctx";

// A workspace with two companies (three directors, a registered address each), three Oakportal templates that share questions, a list of people and a section to tick, and
// a Word one: what Generate documents needs. Everybody and everything in it is made up.
export async function makeGenerateFixture(label: string) {
  const line = (text: string, attrs: object = {}): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null, ...attrs }, content: [{ type: "text", text }] });
  const head = (text: string, level = 2): TiptapNode => ({ type: "heading", attrs: { textAlign: "center", level }, content: [{ type: "text", text }] });
  const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });

  const RESOLUTION: TiptapNode = {
    type: "doc",
    content: [
      section("open", "Heading", { use: "required" }, head("{{company.name}}"), line("(UEN {{company.uen}})", { textAlign: "center" }), head("Directors’ resolutions in writing"), line("Dated {{meeting.date}}. The registered address of the Company is {{company.registeredAddress}}.")),
      section("appoint", "Appoint a director", { numbered: true }, head("Appointment of director", 3), line("That {{new.name}} (ID {{new.idNumber}}), of {{new.address}}, who has agreed to act, be appointed a director of the Company with effect from {{effective.date}}.")),
      section("bank", "Open a bank account", { use: "off", numbered: true }, head("Bank account", 3), line("That an account be opened with {{bank.name}}, and that the directors may sign for it.")),
      section("sign", "Signatures", { repeat: "directors" }, line("Signed by {{director.name}}, director")),
    ],
  };
  const CONSENT: TiptapNode = { type: "doc", content: [section("open", "Consent", { use: "required" }, head("Consent to act as director"), line("I, {{new.name}}, of {{new.address}}, agree to act as a director of {{company.name}} with effect from {{effective.date}}."), line("Date: {{meeting.date}}"))] };
  const LETTER: TiptapNode = { type: "doc", content: [section("open", "Letter", { use: "required" }, line("{{meeting.date}}"), line("{{company.name}}"), line("{{company.registeredAddress}}"), line("Please sign the enclosed papers and send them back to us by {{return.date}}."), line("Yours sincerely,"))] };
  const QUESTIONS = [
    { type: "field", key: "new.name", valueType: "person", label: "New director" },
    { type: "field", key: "meeting.date", valueType: "date", label: "Date of the documents" },
    { type: "field", key: "effective.date", valueType: "date", label: "Takes effect on" },
    { type: "field", key: "return.date", valueType: "date", label: "Signed copies back by" },
    { type: "field", key: "bank.name", valueType: "choice", label: "Bank", options: ["ZZ Bank", "ZZ Savings"] },
  ];

  const t = await makeRecordFixture(label);
  const role = await makeRole(t.ws.id, [["templates", "READ"], ["templates", "CREATE"], ["templates", "UPDATE"]]);
  const user = await makeUser({ name: "ZZ UX TEST Template maker" });
  await makeMembership(user.id, t.ws.id, role.id);
  const maker = personCtx(user.id, t.ws.id, role.id);
  const companies = [await t.company("ZZ UX TEST Kopi Lane Pte. Ltd."), await t.company("ZZ UX TEST Harbour Kite Pte. Ltd.")];
  const directors = [["ZZ Tan Siti", "S1234567D", "5 ZZ Close, Singapore 258888"], ["ZZ Lim Wei", "T7654321Z", "22 ZZ Avenue, Singapore 310000"], ["ZZ Ong Mei", "S7654321A", "90 ZZ Street, Singapore 560000"]];
  for (const [index, company] of companies.entries()) {
    await t.address(company.id, { fullAddress: index + 1 + " ZZ Road\nSingapore 048616" });
    for (const [name, id, address] of index === 0 ? directors : directors.slice(0, 1)) {
      await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: company.id, role: "DIRECTOR", name: name!, address, idNumberEncrypted: encryptText(id!), idNumberPrefix: id!.slice(0, 1), idNumberLast4: id!.slice(-4), idNumberHash: "zz-" + index + id + t.ws.id, identificationType: "NRIC" } });
    }
  }
  const template = async (name: string, category: string, contentJson: TiptapNode) => {
    const { value } = await createTemplate(maker, { name, category, pageSize: "A4", contentJson });
    const kept = (value.placeholders as { key: string }[]).filter(({ key }) => !QUESTIONS.some((one) => one.key === key));
    const asked = QUESTIONS.filter(({ key }) => JSON.stringify(contentJson).includes("{{" + key + "}}"));
    return db.documentTemplate.update({ where: { id: value.id }, data: { placeholders: [...asked, ...kept] as Prisma.InputJsonArray } });
  };
  const resolution = await template("ZZ UX TEST Directors’ resolution", "RESOLUTION", RESOLUTION);
  const consent = await template("ZZ UX TEST Consent to act", "RESOLUTION", CONSENT);
  const letter = await template("ZZ UX TEST Cover letter", "LETTER", LETTER);
  const word = await t.word(["company.name", "custom.zz_reason"], "ZZ UX TEST Word notice");
  return { ...t, maker, companies, resolution, consent, letter, word, wordOf: t.word };
}
