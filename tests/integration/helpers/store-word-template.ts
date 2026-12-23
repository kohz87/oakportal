import { createHash } from "node:crypto";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { wordSample } from "../../helpers/word-sample";

// A made-up Word template with its file in storage. Without bytes it holds one line and the company's name, and prints the same after converting.
export async function storeWordTemplate(user: { workspaceId: string; userId: string }, { name = "ZZ UX TEST secret name", bytes }: { name?: string; bytes?: Uint8Array } = {}) {
  const W = wordSample();
  const file = bytes ?? (await W.file(W.text("ZZ secret wording") + W.p(W.field("company.name"))));
  const storageKey = user.workspaceId + "/templates/oakdoc/" + Math.random().toString(36).slice(2) + ".docx";
  await getStorageProvider().put(storageKey, file);
  const oakDoc = { storageKey, sha256: createHash("sha256").update(file).digest("hex"), fileName: "ZZ.docx", fileSize: file.byteLength, fieldTags: ["company.name"], unsupportedTags: [], schemaVersion: 1 };
  return db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name, category: "LETTER", content: "", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: user.userId } });
}
