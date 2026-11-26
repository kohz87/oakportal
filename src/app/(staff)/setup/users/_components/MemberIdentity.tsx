import { Avatar } from "@/components/ui";
import type { MemberRow } from "../_lib/to-member-rows";

export function MemberIdentity({ row }: { row: MemberRow }) {
  return (
    <span className="row-center">
      <Avatar name={row.name} />
      <span className="a">
        <b>{row.name}</b>
        <span>{row.email}</span>
      </span>
    </span>
  );
}
