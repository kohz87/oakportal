import { NAME_CHECK_BODY_MAX_BYTES } from "./name-check-body-limit";

export type NameCheckBodyResult = { ok: true; text: string } | { ok: false; status: 400 | 411 | 413 };

// Reads the body of a name check with no allowance: a declared length is required and within the limit, and the bytes are counted
// as they arrive, so a header that lies cannot make the server read more than the limit.
export async function readNameCheckBody(request: Request): Promise<NameCheckBodyResult> {
  const declared = request.headers.get("content-length");
  if (declared === null || !/^\d+$/.test(declared.trim())) return { ok: false, status: 411 };
  if (Number(declared) > NAME_CHECK_BODY_MAX_BYTES) return { ok: false, status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400 };
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > NAME_CHECK_BODY_MAX_BYTES) {
      await reader.cancel();
      return { ok: false, status: 413 };
    }
    chunks.push(value);
  }
  return { ok: true, text: Buffer.concat(chunks).toString("utf8") };
}
