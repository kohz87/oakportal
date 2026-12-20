// A 303 back to a page: the browser reloads it with the notice in the query.
export function seeOther(location: string, cookie: string | null = null): Response {
  const headers = new Headers({ Location: location });
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
