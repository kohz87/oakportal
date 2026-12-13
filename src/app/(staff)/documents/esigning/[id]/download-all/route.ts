import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError, ConflictError, PermissionError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { buildCompletedZip } from "@/server/esigning/build-completed-zip";
import { fileResponse } from "../../_lib/file-response";

type RouteContext = { params: Promise<{ id: string }> };

// Every finished file of a completed envelope in one zip. Needs e-signing read in the active workspace. This is a plain link, so a
// failure goes back to the envelope's page (keeping its ?back=), which says why, rather than to a bare text page.
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  try {
    const ctx = await requireCtx();
    const zip = await buildCompletedZip(ctx, { envelopeId: id });
    return fileResponse(zip.bytes, "application/zip", zip.name, false);
  } catch (err) {
    if (!(err instanceof AppError)) logUnexpectedError("Could not make the zip of a completed envelope", err);
    const query = new URLSearchParams({
      download: err instanceof PermissionError ? "denied" : err instanceof ConflictError ? "not-ready" : "failed",
    });
    const back = new URL(request.url).searchParams.get("back");
    if (back) query.set("back", back);
    return new Response(null, { status: 303, headers: { Location: "/documents/esigning/" + encodeURIComponent(id) + "?" + query.toString() } });
  }
}
