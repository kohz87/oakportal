import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { SignedEnvelope } from "./find-signed-envelope";

// The stored PDF to show for a document. A document that is no longer a draft shows its signed copy first, then its own
// PDF, then the copy filed in the vault (only for someone who can read the vault). A draft shows only its own PDF: a vault copy left
// from before it was unlocked holds the old text. Null when none of them exists. The signed copy is passed in already checked for e-signing access and for being current.
export async function findPdfFileId(
  ctx: Ctx,
  doc: { status: string; pdfFileId: string | null; metadata: unknown },
  signed: SignedEnvelope | null,
): Promise<string | null> {
  if (doc.status !== "DRAFT" && signed?.signedFileId) return signed.signedFileId;
  if (doc.pdfFileId) return doc.pdfFileId;
  if (doc.status === "DRAFT") return null;
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  if (typeof metadata.vaultDocumentId !== "string") return null;
  if (!(await hasPermission(ctx, "vault", "read"))) return null;
  const vault = await getScopedDb(ctx).document.findFirst({ where: { id: metadata.vaultDocumentId, deletedAt: null }, select: { fileId: true } });
  return vault?.fileId ?? null;
}
