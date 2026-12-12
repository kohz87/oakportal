import { z } from "zod";
import { requireCtx } from "@/lib/auth/require-ctx";
import { internalId } from "@/lib/validation/internal-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ensurePdfUpload } from "@/server/esigning/ensure-pdf-upload";
import { loadPickerRoot } from "@/server/sharepoint/picker/load-picker-root";
import { pickerCompanyId } from "@/server/sharepoint/picker/picker-company-id";
import { readPickedPdf } from "@/server/sharepoint/picker/read-picked-pdf";
import { errorResponse } from "../../_lib/error-response";
import { fileResponse } from "../../_lib/file-response";

const querySchema = z.object({
  envelopeId: z.string().max(64).optional(),
  companyId: z.string().max(64).optional(),
  itemId: internalId(512),
});

// One SharePoint PDF, shown inline in a new tab. It is read through the same folder, PDF and size checks as adding it, and its bytes are checked as a PDF.
export async function GET(request: Request): Promise<Response> {
  try {
    const parsed = parseOrThrow(querySchema, Object.fromEntries(new URL(request.url).searchParams));
    const ctx = await requireCtx();
    const companyId = await pickerCompanyId(ctx, { envelopeId: parsed.envelopeId || null, companyId: parsed.companyId || null });
    const picker = await loadPickerRoot(ctx, companyId);
    const file = await readPickedPdf(picker, parsed.itemId);
    await ensurePdfUpload(file.bytes);
    return fileResponse(file.bytes, "application/pdf", file.name, true);
  } catch (err) {
    return errorResponse(err);
  }
}
