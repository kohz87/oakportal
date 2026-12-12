import { loadLinkContext } from "../_lib/load-link-context";
import { allowDraftSave } from "../_lib/allow-draft-save";
import { readCappedForm } from "@/lib/http/read-capped-form";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { ConflictError, ValidationError } from "@/lib/errors";
import { refreshedAccessHeaders } from "../_lib/refreshed-access-headers";
import { readDraftForm } from "../_lib/read-draft-form";
import { refused } from "../_lib/refused";
import { tooLarge } from "../_lib/too-large";
import { saveDraftAnswers } from "@/server/esigning/public/save-draft-answers";

// Saved progress: the answers of the signer, as drafts, while they fill the page. Every save is checked like a signature.
const SAVE_BODY_BYTES = 2 * 1024 * 1024;
const NO_STORE = "private, no-store";

function answer(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": NO_STORE, ...extra } });
}

// Answers a draft save. The reply carries no names and no answers, only the revision saved.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await params;
  if (isServerActionRequest(request.headers)) return refused(403);
  const link = await loadLinkContext(token, request.headers.get("cookie"));
  if (!link) return refused(404);
  if (link.session.state !== "sign") {
    // A code-protected signer whose session ran out is asked for the code again; anything else is a closed page.
    return link.session.state === "code" ? answer(401, { reason: "session" }) : answer(409, { reason: "closed" });
  }
  if (!(await allowDraftSave(token, request.headers))) return answer(429, { reason: "rate" });
  const body = await readCappedForm(request, SAVE_BODY_BYTES);
  if (!body.ok) return body.status === 413 ? tooLarge() : refused(body.status);
  const draft = readDraftForm(body.form);
  if (!draft) return refused(400);
  try {
    const saved = await saveDraftAnswers(link.ctx, {
      envelopeId: link.envelopeId,
      recipientId: link.recipientId,
      accessVerified: link.accessVerified,
      revision: draft.revision,
      fields: draft.fields,
      signature: draft.signature,
      initials: draft.initials,
      now: link.now,
    });
    if (saved.kind === "stale") return answer(409, { reason: "stale", revision: saved.revision }, { "Cache-Control": NO_STORE });
    return answer(200, { revision: saved.revision }, refreshedAccessHeaders(token, link));
  } catch (err) {
    if (err instanceof ConflictError) return answer(409, { reason: "closed" });
    if (err instanceof ValidationError) return refused(400);
    logUnexpectedError("save signing draft", err);
    return refused(500);
  }
}
