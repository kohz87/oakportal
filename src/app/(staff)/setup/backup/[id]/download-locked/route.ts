import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import { confirmLockedDownload } from "@/server/backups/lock/confirm-locked-download";
import { downloadWorkspaceBackup } from "@/server/backups/download-workspace-backup";
import type { LockedDownload } from "@/server/backups/lock/confirm-locked-download";
import { contentDisposition } from "@/lib/http/content-disposition";

// Downloads a backup after the person types its password again. The password is posted in the body, never in the URL.
export async function POST(request: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await props.params;
  try {
    // A form post from another site is refused (defence in depth; the session cookie is SameSite=Lax as well).
    if (request.headers.get("sec-fetch-site") === "cross-site") {
      return new Response("This request came from another site.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    const ctx = await requireCtx();
    const form = await request.formData();
    const password = form.get("password");
    const confirmed = await confirmLockedDownload(ctx, { backupId: id, password: typeof password === "string" ? password : "" });
    const file: LockedDownload = confirmed.locked ? confirmed.file : await downloadWorkspaceBackup(ctx, { backupId: id });
    return new Response(file.bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": contentDisposition("attachment", file.fileName),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AppError) {
      return new Response(err.message, { status: err.httpStatus, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    logger.error("Locked backup download failed", { reason: err instanceof Error ? err.message : "unknown" });
    return new Response("The backup could not be downloaded.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
