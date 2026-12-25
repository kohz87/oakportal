import type { OtherSignatureRow } from "@/server/esigning/public/load-other-signatures";
import type { OtherMark } from "./signing-model";

// Other signers' pictures and words as the page draws them. Each mark gets the picture URL of the first field that shares its image, so the
// browser never sees a storage id. Nothing here carries imageFileId.
export function otherSignatureMarks(rows: OtherSignatureRow[], token: string): OtherMark[] {
  const firstFieldByFile = new Map<string, string>();
  for (const row of rows) {
    if (row.kind !== "text" && !firstFieldByFile.has(row.imageFileId)) firstFieldByFile.set(row.imageFileId, row.fieldId);
  }
  return rows.map((row) => {
    const box = {
      key: row.fieldId,
      documentId: row.documentId,
      page: row.pageNumber,
      x: row.xPercent,
      y: row.yPercent,
      width: row.widthPercent,
      height: row.heightPercent,
      signerName: row.signerName,
    };
    if (row.kind === "text") return { ...box, kind: "text", text: row.text };
    const imageUrl = "/s/" + encodeURIComponent(token) + "/signatures/" + encodeURIComponent(firstFieldByFile.get(row.imageFileId) ?? row.fieldId);
    return { ...box, kind: row.kind, imageUrl };
  });
}
