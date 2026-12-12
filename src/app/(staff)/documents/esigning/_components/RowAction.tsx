import Link from "next/link";
import type { EnvelopeListRow } from "./envelope-list-row";
import { envelopeHref } from "../_lib/envelope-href";
import { RemindButton } from "./RemindButton";

// The one button of a row, as decided by the row's action: Continue (a draft), Remind (an open envelope someone can be reminded on)
// or View. A person without the right is given View, so the button always does something they may do.
export function RowAction({
  row,
  listHref,
}: {
  row: EnvelopeListRow;
  listHref: string;
}) {
  if (row.action === "remind") {
    return (
      <span className="esg-tip">
        <RemindButton envelopeId={row.id} title={row.title} />
      </span>
    );
  }
  const text = row.action === "continue" ? "Continue" : "View";
  return (
    <span className="esg-tip">
      <Link
        className="btn sm esg-act"
        href={envelopeHref(row, listHref)}
        aria-label={text + " " + row.title}
      >
        {text}
      </Link>
    </span>
  );
}
