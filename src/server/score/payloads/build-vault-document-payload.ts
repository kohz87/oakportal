import type { Ctx } from "@/lib/ctx/types";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { getVaultDocument } from "@/server/vault/get-vault-document";
import { appLink } from "../app-link";

// One vault document: its name, category and company only. Never ID numbers and never the page text or file content.
export async function buildVaultDocumentPayload(ctx: Ctx, documentId: string): Promise<TriggerPayload> {
  const detail = await getVaultDocument(ctx, documentId);
  const doc = detail.document;
  const category = doc.category ? humanizeEnum(doc.category) : "No category";
  return {
    ref: doc.fileName,
    title: "Vault document: " + doc.fileName,
    recordId: documentId,
    link: appLink("/documents/vault/" + documentId),
    details: ["Category: " + category, "Company: " + (detail.companyName ?? "No company")],
  };
}
