import Link from "next/link";
import { Fragment } from "react";
import type { BinMoveStop } from "@/lib/templates/clear/bin-move-stops";

// What stops a move to the recycle bin, each with links to where it can be put right.
export function BinMoveStops({ stops }: { stops: readonly BinMoveStop[] }) {
  return stops.map((stop) => (
    <div key={stop.text} className="stack">
      <p className="form-error">{stop.text}</p>
      {stop.links.length > 0 ? (
        <p>
          {stop.links.map((link, index) => (
            <Fragment key={link.href}>
              {index > 0 ? " · " : null}
              <Link href={link.href}>{link.label}</Link>
            </Fragment>
          ))}
        </p>
      ) : null}
    </div>
  ));
}
