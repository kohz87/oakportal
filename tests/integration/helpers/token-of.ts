// The token of a signing address: the path segment after /s/. Kept in memory only.
export const tokenOf = (url: string) => decodeURIComponent(new URL(url).pathname.split("/")[2] ?? "");
