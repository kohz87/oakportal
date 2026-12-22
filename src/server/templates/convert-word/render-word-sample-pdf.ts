import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { requirePermission } from "@/lib/permissions/require-permission";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { describeUnsupportedOakDocTags } from "@/lib/templates/oak-doc/describe-unsupported-oak-doc-tags";
import { fillOakDoc } from "@/lib/templates/oak-doc/fill-oak-doc";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { PDF_UNAVAILABLE_NOTE, WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { loadOakDocFill } from "@/server/generation/load-oak-doc-fill";
import { getTemplate } from "../get-template";
import { readWordTemplateFileState } from "../read-word-template-file-state";
import { sampleCompanyId } from "../sample-company-id";

// A Word template filled with the sample company, the one the template preview uses, as a PDF. Nothing is stored and no question is
// answered, so ID numbers stay masked and questions show as blank.
export async function renderWordSamplePdf(ctx: Ctx, templateId: string): Promise<{ bytes: Uint8Array; fileName: string }> {
  await requirePermission(ctx, "templates", "read");
  const template = await getTemplate(ctx, templateId);
  if (!isOakDocTemplate(template.contentJson)) throw new ValidationError("This is not a Word template.");
  const file = await readWordTemplateFileState(template.contentJson);
  if (file.state !== "ready") throw new ValidationError(file.state === "missing" ? WORD_TEMPLATE_REFUSAL : WORD_TEMPLATE_MISMATCH);
  const scan = await scanOakDocFile(file.bytes);
  const unsupported = describeUnsupportedOakDocTags(scan.unsupportedTags);
  if (unsupported.length > 0) throw new ValidationError("This Word template uses " + unsupported.join(" and ") + ", which Oakportal can't fill in yet.");
  const fill = await loadOakDocFill(ctx, { companyId: await sampleCompanyId(ctx), documentId: "", master: {}, askedTags: readOakDocAskedTags(template.contentJson, template.category), tags: scan.controlTags });
  const pdf = await convertDocxToPdf((await fillOakDoc(file.bytes, fill)).bytes);
  if (pdf.kind === "unavailable") throw new ValidationError(PDF_UNAVAILABLE_NOTE + ".");
  return { bytes: pdf.bytes, fileName: sanitizeFileName(template.name) + ".pdf" };
}
