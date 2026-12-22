import { clientIp } from "@/lib/http/client-ip";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { formAccessFor } from "@/server/forms/public/form-access-for";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { resolveFormByPublicId } from "@/server/forms/public/resolve-form-by-public-id";
import { checkCompanyName } from "./check-company-name";
import { checkNameCheckRate } from "./check-name-check-rate";
import { hasNameCheckField } from "./has-name-check-field";
import { jsonResponse } from "./json-response";
import { makeNameCheckProof } from "./make-name-check-proof";
import { NAME_CHECK_BODY_MAX_BYTES } from "./name-check-body-limit";
import { takeNameCheckSlot } from "./take-name-check-slot";
import { parseNameCheckRequest } from "./parse-name-check-request";
import { readNameCheckBody } from "./read-name-check-body";

// POST /f/<publicId>/name-check, sent by the company name question on a public form. The order of the checks: a server action
// is refused; the declared length is required and small; the public id must resolve (unknown is a 404, and nothing is recorded);
// the name-check allowances are taken; the form must be open; the body is read with its cap; the question must be a company name
// question of this form; then the check runs, if one of the few search places is free (otherwise 429). Answers with the result and a signed proof of the check as JSON. Nothing is written to the database.
export async function handleNameCheckPost(request: Request, publicId: string): Promise<Response> {
  if (isServerActionRequest(request.headers)) return new Response("Forbidden", { status: 403 });
  const header = request.headers.get("content-length");
  if (header === null || !/^\d+$/.test(header.trim())) return new Response("Length required", { status: 411 });
  if (Number(header) > NAME_CHECK_BODY_MAX_BYTES) return new Response("Payload too large", { status: 413 });
  const found = await resolveFormByPublicId(publicId);
  if (!found) return new Response("Not found", { status: 404 });
  if (!(await checkNameCheckRate(clientIp(request.headers), found.publicId))) return jsonResponse({ error: "Too many checks. Try again later." }, 429);
  const ctx = makeFormPublicCtx(found.workspaceId, found.formId);
  // Only an open form: a draft, a closed or a deleted form answers as not found.
  if ((await formAccessFor(ctx, found.formId)) !== "open") return new Response("Not found", { status: 404 });
  const body = await readNameCheckBody(request);
  if (!body.ok) return new Response("Bad request", { status: body.status });
  const parsed = parseNameCheckRequest(body.text);
  if (!parsed) return jsonResponse({ error: "Enter a company name of 2 to 300 characters." }, 400);
  if (!(await hasNameCheckField(ctx, found.formId, parsed.fieldKey))) return new Response("Not found", { status: 404 });
  // Only a few searches at once in this process, so a burst cannot use up the connections that saves and submits need.
  const release = takeNameCheckSlot();
  if (!release) return jsonResponse({ error: "Too many checks. Try again later." }, 429);
  try {
    const result = await checkCompanyName(ctx, parsed.name);
    // The proof lets Continue and Submit know this very name was checked for this question, without searching again.
    const proof = makeNameCheckProof({ formId: found.formId, fieldKey: parsed.fieldKey, name: parsed.name, nowMs: Date.now() });
    return jsonResponse({ ...result, proof }, 200);
  } finally {
    release();
  }
}
