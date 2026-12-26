import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { ResolutionItem } from "@/lib/templates/resolutions/resolution-list-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { makeVaultUser } from "./make-vault-user";

const GRANTS: [string, PermissionAction][] = ["generation:READ", "generation:CREATE", "generation:UPDATE", "templates:READ", "templates:CREATE", "templates:UPDATE", "partials:READ", "partials:CREATE", "partials:UPDATE", "partials:DELETE", "companies:READ", "contacts:READ", "vault:CREATE", "vault:READ", "billing:READ", "automations:READ"].map((one) => one.split(":") as [string, PermissionAction]);
// A resolution template as Oakcloud's are once converted (a subject line, a place for numbered resolutions, a signed date), standard clauses with questions, and a preset of two of
// them the way Oakcloud wrote it. Everything in it is made up.
export async function makeResolutionFixture(label: string) {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "required"), ...attrs }, content });
  const t = await makeVaultUser(label, GRANTS);
  const clause = async (name: string, header: string, text: string) => (await createPartial(t.ctx, { name, displayName: "ZZ " + name, category: "RESOLUTION", contentJson: { type: "doc", content: [line(text)] } }).then(async (made) => {
    if (made.kind !== "done") throw new Error("The clause was not made.");
    return db.templatePartial.update({ where: { id: made.value.id }, data: { header } });
  }));
  const bank = await clause("zz-bank", "OPENING OF BANK ACCOUNT", "RESOLVED that an account be opened with {{custom.bankName}} on {{resolution.date}}.");
  const office = await clause("zz-office", "CHANGE OF OFFICE", "RESOLVED that the office move to {{custom.newOffice}}.");
  const preset: { subject: string; sections: ResolutionItem[] } = { subject: "ZZ Subject of the day", sections: [{ id: "one", kind: "PARTIAL", heading: "OPENING OF BANK ACCOUNT", partialId: bank.id }, { id: "two", kind: "PARTIAL", heading: "CHANGE OF OFFICE", partialId: office.id }] };
  const doc: TiptapNode = {
    type: "doc",
    content: [
      section("open", {}, line("Resolutions of {{company.name}}")),
      section("subject", { use: "off", rule: { field: "resolution.subjectLine", op: "truthy" } }, line("{{resolution.subjectLine}}")),
      section("slot", { repeat: "resolutions", numbered: true, numberStop: true }, { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "{{resolution.heading}}" }] }, line("{{resolution.wording}}")),
      section("dated", {}, line("Dated {{resolution.date}}")),
    ],
  };
  const { value } = await createTemplate(t.ctx, { name: "ZZ UX TEST Resolutions", category: "RESOLUTION", pageSize: "A4", contentJson: doc });
  const template = await db.documentTemplate.update({ where: { id: value.id }, data: { compositionType: "RESOLUTION", resolutionPreset: preset as unknown as Prisma.InputJsonObject } });
  return { ...t, bank, office, preset, template, clause };
}
