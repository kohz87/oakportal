import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { createTemplate } from "@/server/templates/create-template";
import { makeGenerateFixture } from "./make-generate-fixture";
import { makeMembership } from "./make-membership";
import { makeRecordContact } from "./make-record-contact";
import { makeRole } from "./make-role";
import { makeUser } from "./make-user";
import { personCtx } from "./person-ctx";

const SENDER: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["esigning", "READ"], ["esigning", "CREATE"], ["esigning", "UPDATE"]];

// What sending a batch for signing needs, all made up: the companies of makeGenerateFixture with an email for each director, somebody who may send (sender), and templates that ask nothing:
// papers and minutes, which every director signs; letter, which nobody signs; witnessed, where nobody is named for the witness. letterAsking asks for two dates.
export async function makeSigningBatchFixture(label: string) {
  const t = await makeGenerateFixture(label);
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
  const sign = (role: string): TiptapNode => ({ type: "oakSignature", attrs: { role, fields: ["signature", "name", "date"] } });
  const directors = section("sign", "Signatures", { repeat: "directors" }, sign("Director"));
  const template = async (name: string, ...content: TiptapNode[]) => (await createTemplate(t.maker, { name, category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value;
  const papers = await template("ZZ UX TEST Resolution to sign", line("{{company.name}}"), line("The registered address of the Company is {{company.registeredAddress}}. The directors have resolved that the accounts be approved."), directors);
  const minutes = await template("ZZ UX TEST Minutes to sign", line("Minutes of {{company.name}}"), line("The minutes were read and agreed."), directors);
  const letter = await template("ZZ UX TEST Covering letter", line("{{company.name}}"), line("Please read and sign the enclosed papers."));
  const witnessed = await template("ZZ UX TEST Witnessed paper", line("{{company.name}}"), directors, section("witness", "Witness", {}, sign("Witness")));

  const role = await makeRole(t.ws.id, SENDER);
  const user = await makeUser({ name: "ZZ UX TEST Sender" });
  await makeMembership(user.id, t.ws.id, role.id);
  const officers = await db.companyOfficer.findMany({ where: { workspaceId: t.ws.id }, orderBy: { createdAt: "asc" } });
  for (const officer of officers) {
    // Kopi Lane's ZZ Tan Siti is also Harbour Kite's director, with one contact for each record.
    const contact = await makeRecordContact(t.ws.id, { name: officer.name, email: officer.name.toLowerCase().replace(/\W+/g, ".") + "@example.com" });
    await db.companyOfficer.update({ where: { id: officer.id }, data: { contactId: contact.id } });
  }
  return { ...t, sender: personCtx(user.id, t.ws.id, role.id), papers, minutes, letter, letterAsking: t.letter, witnessed };
}
