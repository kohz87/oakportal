// Trailing slashes do not change the page: "/login/" is "/login".
export function withoutTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}
