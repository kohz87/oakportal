// The clear link token from a signing link URL (the part after /s/).
export function tokenFromLink(url: string): string {
  return decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));
}
