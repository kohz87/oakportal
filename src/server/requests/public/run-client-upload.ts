import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import { AppError } from "@/lib/errors";
import { readUploadFile } from "@/lib/uploads/read-upload-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { clientUploadForItem } from "../client-upload-for-item";
import { itemIdSchema, uploaderNameSchema } from "../schemas";
import { noticeCodeOf } from "./notice-code-of";
import { resolveRequestByToken } from "./resolve-request-by-token";
import { uploadRateKey } from "./upload-rate-key";
import { UPLOAD_RATE_RULE } from "./upload-rate-rule";

// Runs one upload posted from a public request page and returns the page to show next. The page gets a notice code only.
export async function runClientUpload(token: string, form: FormData): Promise<string> {
  const base = "/r/" + encodeURIComponent(token);
  const link = await resolveRequestByToken(token);
  if (!link) return base;
  const key = uploadRateKey(token);
  const limit = await checkRateLimit([{ key, ...UPLOAD_RATE_RULE }]);
  await recordAttempt(key);
  if (!limit.ok) return base + "?msg=rate";
  try {
    const rawName = form.get("uploaderName");
    const rawItem = form.get("itemId");
    const name = parseOrThrow(uploaderNameSchema, typeof rawName === "string" ? rawName : "");
    const itemId = parseOrThrow(itemIdSchema, typeof rawItem === "string" ? rawItem : "");
    const file = await readUploadFile(form.get("file"));
    const ctx = makeClientLinkCtx(link.workspaceId, name, link.requestId);
    await clientUploadForItem(ctx, { itemId, uploaderName: name, file });
    return base + "?msg=uploaded";
  } catch (err) {
    if (!(err instanceof AppError)) console.error("Client upload failed", err);
    return base + "?msg=" + noticeCodeOf(err);
  }
}
