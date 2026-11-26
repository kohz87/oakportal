// Reads a multipart body as FormData, but gives up (null) once more than maxBytes have arrived, whatever the
// Content-Length header claimed. The body is counted as it streams, so an oversized upload is never held in memory.
export async function readLimitedForm(request: Request, maxBytes: number): Promise<FormData | null> {
  const contentType = request.headers.get("content-type");
  if (!request.body || !contentType) return null;
  let seen = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      seen += chunk.byteLength;
      if (seen > maxBytes) controller.error(new Error("Request body too large"));
      else controller.enqueue(chunk);
    },
  });
  try {
    return await new Response(request.body.pipeThrough(counter), { headers: { "content-type": contentType } }).formData();
  } catch {
    return null;
  }
}
