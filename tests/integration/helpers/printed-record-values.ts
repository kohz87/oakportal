import JSZip from "jszip";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { readStoredFile } from "@/lib/storage/read-file";

// What a made document of makeRecordFixture's templates says for each field, in the order of its lines. A field left as a marked blank is null. A bare line
// break in HTML shows as a space.
export async function printedRecordValues(ctx: Ctx, documentId: string, keys: readonly string[]): Promise<Record<string, string | null>> {
  const plainText = (xml: string) => xml.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&(#39|apos);/g, "'").replace(/&amp;/g, "&");
  const made = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
  const lines: string[] = [];
  if (made.docxFileId) {
    const xml = await (await JSZip.loadAsync((await readStoredFile(ctx, made.docxFileId)).bytes)).file("word/document.xml")!.async("string");
    for (const [paragraph] of xml.matchAll(/<w:p>[\s\S]*?<\/w:p>/g)) lines.push(plainText(paragraph.replace(/<w:br\s*\/>/g, "\n")));
  } else {
    for (const [, index, value] of made.content.matchAll(/\[\[(\d+)\|([\s\S]*?)\|\]\]/g)) lines[Number(index)] = value!.includes('class="tpl-missing"') ? "" : plainText(value!.replace(/\s*[\r\n]+\s*/g, " ").replace(/<br\s*\/?>/g, "\n"));
  }
  return Object.fromEntries(keys.map((key, index) => [key, lines[index] === undefined || lines[index] === "" || lines[index]!.includes("{{") ? null : lines[index]!]));
}
