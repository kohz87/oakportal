// A 303 back to a page: the browser reloads it with the notice in the query.
export function seeOther(location: string): Response {
  return new Response(null, { status: 303, headers: { Location: location } });
}
