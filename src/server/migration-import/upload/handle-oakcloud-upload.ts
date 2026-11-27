import { requireCtx } from "@/lib/auth/require-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { httpStatusOf } from "@/lib/http-status-of";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { oakcloudImportEnabled } from "../access/oakcloud-import-enabled";
import { isSameOriginRequest } from "./is-same-origin-request";
import { jsonResponse } from "./json-response";
import { oakcloudImportMaxBytes } from "./oakcloud-import-max-bytes";
import { readDeclaredLength } from "./read-declared-length";
import { readUploadFileName } from "./read-upload-file-name";
import { uploadOakcloudBackup } from "./upload-oakcloud-backup";

// The body of POST /setup/backup/import/upload. Checks run before the body is read: feature flag (404 when off),
// server action and RSC headers, same-origin, the session, then the declared length. The file streams to disk.
export async function handleOakcloudUpload(request: Request): Promise<Response> {
  if (!oakcloudImportEnabled()) return jsonResponse(404, { ok: false, error: "Not found." });
  if (isServerActionRequest(request.headers)) return jsonResponse(403, { ok: false, error: "Forbidden." });
  if (!isSameOriginRequest(request.headers)) return jsonResponse(403, { ok: false, error: "Forbidden." });
  let ctx: Ctx;
  try {
    ctx = await requireCtx();
  } catch {
    return jsonResponse(401, { ok: false, error: "Sign in to continue." });
  }
  const declaredBytes = readDeclaredLength(request.headers);
  if (declaredBytes !== null && declaredBytes > oakcloudImportMaxBytes()) {
    return jsonResponse(413, { ok: false, error: "The file is larger than the import limit set on this install." });
  }
  if (!request.body) return jsonResponse(400, { ok: false, error: "The upload is empty." });
  try {
    const row = await uploadOakcloudBackup(ctx, {
      body: request.body,
      fileName: readUploadFileName(request.headers),
      declaredBytes,
    });
    return jsonResponse(200, { ok: true, id: row.id });
  } catch (err) {
    const status = err instanceof ValidationError ? 422 : httpStatusOf(err);
    const message = status === 500 ? "The upload did not finish. Try again." : (err as Error).message;
    return jsonResponse(status, { ok: false, error: message });
  }
}
