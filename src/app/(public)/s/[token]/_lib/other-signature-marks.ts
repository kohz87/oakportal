import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import type { OtherMark } from "./signing-model";

// Other signers' pictures as the page draws them. Each mark gets the picture URL of the first field that shares its image, so the
// browser never sees a storage id. Nothing here carries imageFileId.
export function otherSignatureMarks(rows: OtherSignatureRow[], token: string): OtherMark[] {
  const firstFieldByFile = new Map<string, string>();
  for (const row of rows) {
    if (!firstFieldByFile.has(row.imageFileId)) firstFieldByFile.set(row.imageFileId, row.fieldId);
  }
  return rows.map((row) => ({
    key: row.fieldId,
    documentId: row.documentId,
    page: row.pageNumber,
    x: row.xPercent,
    y: row.yPercent,
    width: row.widthPercent,
    height: row.heightPercent,
    kind: row.kind,
    signerName: row.signerName,
    imageUrl:
      "/s/" + encodeURIComponent(token) + "/signatures/" + encodeURIComponent(firstFieldByFile.get(row.imageFileId) ?? row.fieldId),
  }));
}
