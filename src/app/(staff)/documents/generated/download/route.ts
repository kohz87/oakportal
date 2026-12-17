import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { buildGeneratedZip } from "@/server/generation/build-generated-zip";
import { skippedHeader } from "@/server/generation/skipped-header";
import { fileResponse } from "../../esigning/_lib/file-response";

// The PDFs of the ticked generated documents, in one zip. The documents left out are counted in X-Skipped-Count, and as many
// as fit a header are listed in X-Skipped (skippedHeader).
export async function POST(request: Request): Promise<Response> {
  try {
    const ctx = await requireCtx();
    const body = await request.json().catch(() => null);
    const documentIds = (body as { documentIds?: unknown } | null)?.documentIds;
    const zip = await buildGeneratedZip(ctx, { documentIds });
    const response = fileResponse(zip.bytes, "application/zip", zip.name, false);
    response.headers.set("X-Skipped", skippedHeader(zip.skipped));
    response.headers.set("X-Skipped-Count", String(zip.skipped.length));
    return response;
  } catch (err) {
    if (err instanceof AppError) return new Response(err.message, { status: err.httpStatus });
    logUnexpectedError("Generated documents zip failed", err);
    return new Response("Something went wrong.", { status: 500 });
  }
}
