import { Avatar } from "@/components/ui";
import { emailParts } from "../_lib/email-parts";
import type { MemberRow } from "../_lib/to-member-rows";

// The user cell: a 30px avatar, the name in bold and the email under it in muted text.
export function MemberIdentity({ row }: { row: MemberRow }) {
  return (
    <span className="who">
      <Avatar name={row.name} className="sm" />
      <span>
        <b>{row.name}</b>
        <span className="mut" title={row.email}>
          {emailParts(row.email)}
        </span>
      </span>
    </span>
  );
}
