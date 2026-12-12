import { loadSignerFinish } from "@/server/esigning/public/load-signer-finish";
import { allowStatusGet } from "../_lib/allow-status-get";
import { finishStamp } from "../_lib/finish-stamp";
import { loadLinkContext } from "../_lib/load-link-context";
import { refused } from "../_lib/refused";

// The finish screen's light status: a stamp that changes when the screen would, and whether polling can stop. It names
// nobody and gives no titles or file names. It refreshes no cookie.
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  const headers = { "Cache-Control": "no-store" };
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link) return refused(404);
  if (!(await allowStatusGet(token, request.headers))) return new Response(null, { status: 429, headers });
  if (link.session.recipient.requiresAccessCode && !link.accessVerified) return refused(404);
  const state = link.session.state;
  const finish =
    state === "signed" || state === "completed"
      ? await loadSignerFinish(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified: link.accessVerified, now: link.now })
      : null;
  const done = finish === null || finish.phase === "ready" || finish.phase === "unavailable";
  return Response.json({ stamp: finishStamp(state, finish), done }, { headers });
}
