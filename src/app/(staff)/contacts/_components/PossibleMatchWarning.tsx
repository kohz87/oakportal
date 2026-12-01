import Link from "next/link";
import type { PossibleMatch } from "../actions/possible-match-failure";

const WHY: Record<string, string> = {
  SIMILAR_NAME: "has the same name",
  SAME_EMAIL: "has the same email",
  SAME_PHONE: "has the same phone number",
};

// Shown before a contact is created when it looks like an existing one. Each match opens in a new tab so what was typed is kept.
// The Create anyway button is not here: it sits after Create contact, so pressing Enter in a box never chooses it.
export function PossibleMatchWarning({ matches }: { matches: PossibleMatch[] }) {
  if (matches.length === 0) return null;
  return (
    <div className="form-warn possible-match" role="status">
      {matches.map((match) => (
        <p key={match.contactId}>
          Possible match:{" "}
          <Link href={"/contacts/" + match.contactId} target="_blank" rel="noopener">
            {match.fullName}
          </Link>{" "}
          {WHY[match.why] ?? "looks similar"}.
        </p>
      ))}
    </div>
  );
}
