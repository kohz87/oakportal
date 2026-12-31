import type { OfficerRole } from "@/generated/prisma/enums";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

const DIRECTORS: readonly OfficerRole[] = ["DIRECTOR", "MANAGING_DIRECTOR", "ALTERNATE_DIRECTOR", "NOMINEE_DIRECTOR"];

interface Row {
  personKey: string;
  name: string;
  contactId: string | null;
  isCurrent: boolean;
}

export interface ScreenedPerson {
  key: string;
  name: string;
  posts: string;
  contactId: string | null;
  /** A director or shareholder: a check in Sentroweb covers them. */
  isCovered: boolean;
}

// Whom the Screening tab lists besides the company: its officers in office and its present shareholders, each person once with everything they are.
export function screenedPeople({ officers, shareholders }: { officers: readonly (Row & { role: OfficerRole })[]; shareholders: readonly Row[] }): ScreenedPerson[] {
  const people = new Map<string, Omit<ScreenedPerson, "posts"> & { posts: Set<string> }>();
  const rows = [
    ...officers.map((one) => ({ ...one, post: humanizeEnum(one.role), isCovered: DIRECTORS.includes(one.role) })),
    ...shareholders.map((one) => ({ ...one, post: "Shareholder", isCovered: true })),
  ];
  for (const { personKey, name, contactId, isCurrent, post, isCovered } of rows) {
    if (!isCurrent) continue;
    const known = people.get(personKey) ?? { key: personKey, name, posts: new Set<string>(), contactId: null, isCovered: false };
    known.posts.add(post);
    known.contactId ??= contactId;
    known.isCovered ||= isCovered;
    people.set(personKey, known);
  }
  return [...people.values()].map((one) => ({ ...one, posts: [...one.posts].join(", ") }));
}
