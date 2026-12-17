// The notice code a route sent the browser back with; the address itself holds the token, so it is never compared.
export const noticeOf = (res: Response) => new URLSearchParams((res.headers.get("location") ?? "").split("?")[1] ?? "").get("msg");
