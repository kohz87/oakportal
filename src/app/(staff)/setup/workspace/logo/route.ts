import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { httpStatusOf } from "@/lib/http-status-of";
import { readWorkspaceLogo } from "@/server/workspace-settings/read-workspace-logo";

// The workspace logo for the settings preview. 404 when no logo is set.
export async function GET() {
  try {
    const ctx = await requireCtx();
    const logo = await readWorkspaceLogo(ctx);
    if (!logo) return new Response("No logo", { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(new Uint8Array(logo.bytes), {
      status: 200,
      headers: { "Content-Type": logo.mimeType, "Cache-Control": "private, no-cache", "X-Content-Type-Options": "nosniff" },
    });
  } catch (err) {
    const message = err instanceof AppError ? err.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: httpStatusOf(err) });
  }
}
