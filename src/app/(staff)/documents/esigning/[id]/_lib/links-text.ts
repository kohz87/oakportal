// The signing links as plain text for copying: one "Name: link" line each.
export function linksText(links: readonly { name: string; url: string }[]): string {
  return links.map((link) => link.name + ": " + link.url).join("\n");
}
