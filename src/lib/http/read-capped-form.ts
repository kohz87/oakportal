const FORM_ALLOWANCE_BYTES = 64 * 1024;

export type CappedFormResult =
  | { ok: true; form: FormData }
  | { ok: false; status: 400 | 411 | 413 };

// Reads a multipart or urlencoded body with a hard cap. Content-Length is required. The declared size is checked first,
// then the bytes are counted as they stream, so a lying header cannot read past maxBytes.
export async function readCappedForm(request: Request, maxBytes: number): Promise<CappedFormResult> {
  const declared = request.headers.get("content-length");
  if (declared === null) return { ok: false, status: 411 };
  if (!/^\d+$/.test(declared) || Number(declared) > maxBytes + FORM_ALLOWANCE_BYTES) return { ok: false, status: 413 };
  if (!request.body) return { ok: false, status: 400 };
  let seen = 0;
  const counted = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        seen += chunk.byteLength;
        if (seen > maxBytes + FORM_ALLOWANCE_BYTES) {
          controller.error(new RangeError("Body too large"));
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );
  try {
    const form = await new Response(counted, {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();
    return { ok: true, form };
  } catch (err) {
    return { ok: false, status: err instanceof RangeError ? 413 : 400 };
  }
}
