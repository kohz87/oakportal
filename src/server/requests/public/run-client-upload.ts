import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import { AppError } from "@/lib/errors";
import { readUploadFile } from "@/lib/uploads/read-upload-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { clientUploadForItem } from "../client-upload-for-item";
import { itemIdSchema, uploaderNameSchema } from "../schemas";
import { checkUploadIpLimit } from "./check-upload-ip-limit";
import { noticeCodeOf } from "./notice-code-of";
import { resolveRequestByToken } from "./resolve-request-by-token";
import { uploadRateKey } from "./upload-rate-key";
import { UPLOAD_RATE_RULE } from "./upload-rate-rule";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

type FormSource = FormData | (() => Promise<FormData | null>);

// Runs one upload posted from a public request page and returns the page to show next. The page gets a notice code only.
// Order: per-address limit (skipped when no address is known; the per-link limit still applies), link lookup, per-link limit, and only then the body is read (a form source is a function so
// an unknown or throttled caller never makes the server read the body).
export async function runClientUpload(token: string, source: FormSource, ip?: string): Promise<string> {
  const base = "/r/" + encodeURIComponent(token);
  if (ip && !(await checkUploadIpLimit(ip))) return base + "?msg=rate";
  const link = await resolveRequestByToken(token);
  if (!link) return base;
  const key = uploadRateKey(token);
  const limit = await checkRateLimit([{ key, ...UPLOAD_RATE_RULE }]);
  await recordAttempt(key);
  if (!limit.ok) return base + "?msg=rate";
  try {
    const form = typeof source === "function" ? await source() : source;
    if (!form) return base + "?msg=invalid";
    const rawName = form.get("uploaderName");
    const rawItem = form.get("itemId");
    const name = parseOrThrow(uploaderNameSchema, typeof rawName === "string" ? rawName : "");
    const itemId = parseOrThrow(itemIdSchema, typeof rawItem === "string" ? rawItem : "");
    const file = await readUploadFile(form.get("file"));
    const ctx = makeClientLinkCtx(link.workspaceId, name, link.requestId);
    await clientUploadForItem(ctx, { itemId, uploaderName: name, file });
    return base + "?msg=uploaded";
  } catch (err) {
    if (!(err instanceof AppError)) logUnexpectedError("Client upload failed", err);
    return base + "?msg=" + noticeCodeOf(err);
  }
}
