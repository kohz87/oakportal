import { createHash, randomUUID } from "node:crypto";
import JSZip from "jszip";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { FIELD_LOOK, type FieldLook } from "@/lib/templates/field-look/field-look-types";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { makeMembership } from "./make-membership";
import { makeRole } from "./make-role";
import { makeUser } from "./make-user";
import { makeWorkspace } from "./make-workspace";
import { personCtx } from "./person-ctx";

const BASE: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"]];
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

type WordField = { tag: string; title?: string; datePattern?: string; when?: { field: string; operator: string; value?: string } };

// A workspace with somebody who may read contacts (full) and somebody who may not (plain), companies with a registered address, and
// templates of both kinds that print each given field on a line of its own, an Oakportal one in the looks given. A Word field may have options in its title, a date pattern, and a
// condition of its own to stand in.
export async function makeRecordFixture(label: string) {
  const ws = await makeWorkspace(label);
  const staff = async (grants: [string, PermissionAction][]) => {
    const user = await makeUser({ name: "ZZ UX TEST Preparer" });
    const role = await makeRole(ws.id, grants);
    await makeMembership(user.id, ws.id, role.id);
    return personCtx(user.id, ws.id, role.id);
  };
  const full = await staff([...BASE, ["contacts", "READ"]]);
  const plain = await staff(BASE);
  const company = (name: string, data: Partial<Prisma.CompanyUncheckedCreateInput> = {}) =>
    db.company.create({ data: { workspaceId: ws.id, name, uen: "ZZUX" + randomUUID().slice(0, 8).toUpperCase(), ...data } });
  const address = (companyId: string, data: Partial<Prisma.CompanyAddressUncheckedCreateInput> = {}) =>
    db.companyAddress.create({ data: { workspaceId: ws.id, companyId, addressType: "REGISTERED_OFFICE", block: "1", streetName: "ZZ Road", postalCode: "048616", fullAddress: "1 ZZ Road\nSingapore 048616", ...data } });
  const oakportal = (keys: readonly string[], name = "ZZ UX TEST Oakportal", looks: readonly (FieldLook | null)[] = []) => {
    const lines = keys.map((key, index) => "[[" + index + "|{{" + key + "}}|]]");
    return db.documentTemplate.create({
      data: {
        workspaceId: ws.id, name, createdById: full.userId!, content: lines.map((line) => "<p>" + line + "</p>").join(""), placeholders: keys.map((key) => ({ key })),
        contentJson: { type: "doc", content: lines.map((text, index) => ({ type: "paragraph", content: [{ type: "text", text, ...(looks[index] ? { marks: [{ type: FIELD_LOOK, attrs: looks[index] }] } : {}) }] })) },
      },
    });
  };
  const control = ({ tag, title = "Field", datePattern, when }: WordField, index: number) => {
    const date = datePattern ? '<w:date><w:dateFormat w:val="' + datePattern + '"/></w:date>' : "";
    const line = '<w:p><w:sdt><w:sdtPr><w:alias w:val="' + title + '"/><w:tag w:val="' + tag + '"/><w:id w:val="1"/>' + date + "</w:sdtPr><w:sdtContent><w:r><w:t>{{" + tag + "}}</w:t></w:r></w:sdtContent></w:sdt></w:p>";
    return when ? '<w:sdt><w:sdtPr><w:tag w:val="oakdoc.condition.c' + index + '"/></w:sdtPr><w:sdtContent>' + line + "</w:sdtContent></w:sdt>" : line;
  };
  const condition = ({ when }: WordField, index: number) =>
    when ? '<property name="OakDoc.Condition.c' + index + '"><vt:lpwstr>' + JSON.stringify({ schemaVersion: 1, ...when }).replace(/"/g, "&quot;") + "</vt:lpwstr></property>" : "";
  const word = async (given: readonly (string | WordField)[], name = "ZZ UX TEST Word") => {
    const fields = given.map((one) => (typeof one === "string" ? { tag: one } : one));
    const zip = new JSZip();
    zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
    zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + fields.map(control).join("") + "</w:body></w:document>");
    zip.file("docProps/custom.xml", '<?xml version="1.0"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' + fields.map(condition).join("") + "</Properties>");
    const bytes = await zip.generateAsync({ type: "uint8array" });
    const storageKey = ws.id + "/templates/oakdoc/" + randomUUID() + ".docx";
    await getStorageProvider().put(storageKey, bytes);
    const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: name + ".docx", fileSize: bytes.byteLength, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fieldTags: [...new Set(fields.flatMap(({ tag, when }: WordField) => (when ? [tag, when.field] : [tag])))], storageKey, schemaVersion: 1 };
    return db.documentTemplate.create({ data: { workspaceId: ws.id, name, content: '<p data-oakdoc-template="true">Word-format template.</p>', contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: full.userId! } });
  };
  return { ws, full, plain, company, address, oakportal, word };
}
