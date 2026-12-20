// A question's label as one plain line for lists and announcements: tags are dropped (an FAQ's main header is HTML) and
// spaces are collapsed. Light enough for the browser; the server's plainLabel also decodes entities.
export function plainTextLabel(label: string | null, fallback = "Untitled question"): string {
  return (label ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || fallback;
}
