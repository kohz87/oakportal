// One place that names a template: a preset's row or an automation's document step. holderId is what the row belongs to (the preset);
// a holder never gets one template twice.
export type TemplateLink = { id: string; holderId: string; templateId: string };

// The links that move when one template takes the place of another. A holder that already has the new template keeps both of its rows as
// they are. kept: links that were already on `from` before the first switch, so going back leaves them there.
export function linksToMove(links: readonly TemplateLink[], from: string, to: string, kept: readonly string[] = []): string[] {
  const holding = new Set(links.filter((link) => link.templateId === to).map((link) => link.holderId));
  return links.filter((link) => link.templateId === from && !holding.has(link.holderId) && !kept.includes(link.id)).map((link) => link.id);
}
