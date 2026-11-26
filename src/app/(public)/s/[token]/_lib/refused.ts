// An empty answer with the given status.
export function refused(status: number): Response {
  return new Response(null, { status });
}
