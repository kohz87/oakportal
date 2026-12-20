import { mailAttachmentsFit } from "@/lib/mail/mail-attachments-fit";
import type { MailTransportName } from "@/lib/mail/transport-types";
import type { MailMessage } from "@/lib/mail/types";
import { NOTICE_MAX_BYTES, NOTICE_MAX_FILES } from "./notice-limits";

// Chooses the files a staff notice carries: the PDF first, then the uploads in order. A file is added only while the count, the bytes and the
// transport's own limit all still hold; one that does not fit is left out and the next is tried. If the PDF itself does not fit, it is dropped
// and no upload is attached.
export function pickNoticeAttachments(input: {
  transport: MailTransportName;
  base: MailMessage;
  pdf: { name: string; storedFileId: string; size: number } | null;
  uploads: { name: string; storedFileId: string; size: number }[];
}): { attached: { name: string; storedFileId: string }[]; omitted: number; pdfDropped: boolean } {
  const attached: { name: string; storedFileId: string }[] = [];
  const sizes: number[] = [];
  let bytes = 0;
  const tryAdd = (file: { name: string; storedFileId: string; size: number }): boolean => {
    if (attached.length + 1 > NOTICE_MAX_FILES || bytes + file.size > NOTICE_MAX_BYTES) return false;
    const candidate = [...attached, { name: file.name, storedFileId: file.storedFileId }];
    const candidateSizes = [...sizes, file.size];
    if (!mailAttachmentsFit(input.transport, { ...input.base, attachments: candidate }, candidateSizes)) return false;
    attached.push({ name: file.name, storedFileId: file.storedFileId });
    sizes.push(file.size);
    bytes += file.size;
    return true;
  };
  if (input.pdf && !tryAdd(input.pdf)) return { attached: [], omitted: input.uploads.length, pdfDropped: true };
  let omitted = 0;
  for (const upload of input.uploads) {
    if (!tryAdd(upload)) omitted += 1;
  }
  return { attached, omitted, pdfDropped: false };
}
