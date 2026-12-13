import { requireCtx } from "@/lib/auth/require-ctx";
import { getIssuedArtifactFile } from "@/server/esigning/get-issued-artifact-file";
import { fileResponse } from "../../../../_lib/file-response";
import { errorResponse } from "../../../../_lib/error-response";

type RouteContext = { params: Promise<{ id: string; artifactId: string }> };

// Downloads an issued artifact (signed PDF, certificate or package); ?inline=1 opens it in the browser to preview. Needs e-signing read.
export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { id, artifactId } = await params;
  try {
    const ctx = await requireCtx();
    const file = await getIssuedArtifactFile(ctx, { envelopeId: id, artifactId });
    return fileResponse(file.bytes, file.mimeType, file.name, new URL(request.url).searchParams.get("inline") === "1");
  } catch (err) {
    return errorResponse(err);
  }
}
