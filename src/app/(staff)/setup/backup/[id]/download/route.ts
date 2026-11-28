import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import { downloadWorkspaceBackup } from "@/server/backups/download-workspace-backup";
import { contentDisposition } from "@/lib/http/content-disposition";

// Streams a completed backup's gzipped archive. Needs backup:read; other workspaces' ids answer 404.
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await props.params;
  try {
    const ctx = await requireCtx();
    const file = await downloadWorkspaceBackup(ctx, { backupId: id });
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
    logger.error("Backup download failed", { reason: err instanceof Error ? err.message : "unknown" });
    return new Response("The backup could not be downloaded.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
