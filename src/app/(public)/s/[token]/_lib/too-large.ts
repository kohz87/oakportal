// The answer for a body over the size limit.
export function tooLarge(): Response {
  return new Response("Too large", { status: 413, headers: { "Content-Type": "text/plain" } });
}
