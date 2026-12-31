import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { CompanyView } from "./company-view";

export type ScreeningPerson = { key: string; name: string; posts: string; contactId: string | null };

// Whom the Screening tab lists besides the company: its officers in office and its present shareholders, each person once with everything they are.
export function screeningPeople({ officers, shareholders }: Pick<CompanyView, "officers" | "shareholders">): ScreeningPerson[] {
  const people = new Map<string, { key: string; name: string; posts: Set<string>; contactId: string | null }>();
  const rows = [...officers.map((one) => ({ ...one, post: humanizeEnum(one.role) })), ...shareholders.map((one) => ({ ...one, post: "Shareholder" }))];
  for (const { personKey, name, contactId, isCurrent, post } of rows) {
    if (!isCurrent) continue;
    const known = people.get(personKey) ?? { key: personKey, name, posts: new Set<string>(), contactId: null };
    known.posts.add(post);
    known.contactId ??= contactId;
    people.set(personKey, known);
  }
  return [...people.values()].map((one) => ({ ...one, posts: [...one.posts].join(", ") }));
}
